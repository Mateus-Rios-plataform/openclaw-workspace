// Lógica das fontes de dados. Arquivos, comandos e rede chegam por injeção (files, run, fetchJson, probe).
import path from 'node:path'
import { mask } from './mask.mjs'
import { createFiles } from './files.mjs'
import { createRealIo } from './io.mjs'

const GATEWAY_URL = 'http://127.0.0.1:18789/'
const PS_CALL = ['ps', ['-eo', 'pid=,args=']]
const AGENTS_CALL = ['openclaw', ['agents', 'list', '--json']]
const SESSIONS_CALL = ['openclaw', ['sessions', '--all-agents', '--json']]
const LOG_SOURCES = ['boot', 'sentinel', 'vault_watcher', 'vault_log']
const LOG_READ_BYTES = 262144
const LOG_TEXT_MAX = 500
const DEFAULT_LIMIT = 100
const MAX_LIMIT = 500
const WORKING_WINDOW_MS = 120_000
const ANSI = /\u001b\[[0-?]*[ -/]*[@-~]|\u001b[@-Z\\-_]/g

function validateOllamaUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('ollamaUrl inválida')
  }
  const ok = url.protocol === 'http:' && !url.username && !url.password && url.pathname === '/'
    && !url.search && !url.hash && !/[?#]/.test(String(value)) && isPrivateHost(url.hostname)
  if (!ok) throw new Error('ollamaUrl não permitida')
  return url
}

function isPrivateHost(hostname) {
  if (hostname === 'localhost') return true
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname)
  if (!m) return false
  const [a, b, c, d] = m.slice(1).map(Number)
  if ([a, b, c, d].some((n) => n > 255)) return false
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const finiteOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const tokenOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
const stringOrNull = (v) => (typeof v === 'string' ? v : null)
/** `model` pode ser texto ou `{ primary }`. */
const modelName = (v) => (isObject(v) ? stringOrNull(v.primary) : stringOrNull(v))
const parseOutput = (res) => JSON.parse(String(res.stdout))

function toIso(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return null
  return new Date(ms).toISOString()
}

// ---------- serviços ----------

function parseProcesses(stdout) {
  const list = []
  for (const line of String(stdout).split('\n')) {
    const m = /^\s*(\d+)\s+(.*)$/.exec(line)
    if (m) list.push(m[2].trim().split(/\s+/))
  }
  return list
}

/** Primeiro argumento que não é opção, depois do executável. Devolve o índice em `tokens` ou -1. */
const firstOperand = (tokens) => tokens.findIndex((t, i) => i > 0 && !t.startsWith('-'))

function runsPython(tokens, script) {
  if (!/^python[\d.]*$/.test(path.basename(tokens[0]))) return false
  const i = firstOperand(tokens)
  return i > 0 && path.basename(tokens[i]) === script
}

function runsSentinel(tokens) {
  if (path.basename(tokens[0]) !== 'bash') return false
  const i = firstOperand(tokens)
  return i > 0 && path.basename(tokens[i]) === 'sentinel.sh' && tokens[i + 1] === 'run'
}

function runsTunnel(tokens) {
  return path.basename(tokens[0]) === 'cloudflared' && tokens.slice(1).includes('tunnel')
}

// ---------- projetos ----------

function parseHeader(head) {
  const lines = String(head).replace(/^﻿/, '').split(/\r?\n/)
  if (lines[0]?.trimEnd() !== '---') return {}
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---')
  if (end === -1) return {}
  const fields = new Map()
  const duplicated = new Set()
  for (const line of lines.slice(1, end)) {
    const m = /^([A-Za-z0-9_-]+):[ \t]*(.*)$/.exec(line)
    if (!m) continue
    if (fields.has(m[1])) duplicated.add(m[1])
    else fields.set(m[1], parseScalar(m[2]))
  }
  // chave repetida é ambígua: vale como ausente
  for (const key of duplicated) fields.delete(key)
  return Object.fromEntries(fields)
}

function parseScalar(raw) {
  const text = raw.trim()
  const quote = text[0]
  if (quote === '"' || quote === "'") {
    const close = text.indexOf(quote, 1)
    if (close === -1) return null
    const rest = text.slice(close + 1).trim()
    return rest === '' || rest.startsWith('#') ? text.slice(1, close) : null
  }
  const value = text.replace(/(^|\s)#.*$/, '').trim()
  return value === '' ? null : value
}

// ---------- logs ----------

/** Data e hora que existem de verdade; nunca "corrige" 31 de fevereiro nem 24:00. */
function isRealDateTime(date, time, zone) {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute, second] = time.split(':').map(parseFloat)
  const check = new Date(0)
  check.setUTCFullYear(year, month - 1, day)
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return false
  if (hour > 23 || minute > 59 || second >= 60) return false
  if (zone === 'Z') return true
  const [zoneHour, zoneMinute] = zone.slice(1).split(':').map(Number)
  return zoneHour <= 23 && zoneMinute <= 59
}

function logTimestamp(line) {
  const m = /^\s*\[?(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?)(Z|[+-]\d{2}:\d{2})(?=[\]\s]|$)/.exec(line)
  if (!m || !isRealDateTime(m[1], m[2], m[3])) return null
  const ms = Date.parse(`${m[1]}T${m[2]}${m[3]}`)
  return Number.isNaN(ms) ? null : new Date(ms).toISOString()
}

function logLevel(line) {
  if (/erro|error|falha|❌/i.test(line)) return 'error'
  if (/aviso|warn/i.test(line)) return 'warn'
  return 'info'
}

function cutText(line) {
  if (line.length <= LOG_TEXT_MAX) return line
  const high = line.charCodeAt(LOG_TEXT_MAX - 1)
  return line.slice(0, high >= 0xd800 && high <= 0xdbff ? LOG_TEXT_MAX - 1 : LOG_TEXT_MAX)
}

function sanitizeLimit(limit) {
  return Number.isInteger(limit) && limit >= 1 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT
}

// ---------- fábrica ----------

export function createRealSources({ workspace, ollamaUrl, files, run, fetchJson, probe, now = Date.now }) {
  validateOllamaUrl(ollamaUrl)
  const tagsUrl = new URL('/api/tags', ollamaUrl).href
  const psUrl = new URL('/api/ps', ollamaUrl).href
  const io = run && fetchJson && probe ? null : createRealIo({ ollamaUrl })
  const fileApi = files ?? createFiles({ workspace })
  const runCmd = run ?? io.run
  const getJson = fetchJson ?? io.fetchJson
  const probeUrl = probe ?? io.probe

  async function listProcesses(signal) {
    try {
      return parseProcesses((await runCmd(...PS_CALL, { signal })).stdout)
    } catch {
      return null
    }
  }

  async function services(_arg, { signal } = {}) {
    const [ollamaUp, gatewayUp, processes] = await Promise.all([
      Promise.resolve(probeUrl(tagsUrl, { signal })).catch(() => false),
      Promise.resolve(probeUrl(GATEWAY_URL, { signal })).catch(() => false),
      listProcesses(signal),
    ])
    const api = (up) => (up ? ['online', 'API respondendo'] : ['offline', 'sem resposta'])
    const process_ = (found, yes, no) => (processes === null
      ? ['unknown', 'não foi possível verificar os processos']
      : found ? ['online', yes] : ['offline', no])
    const watcher = process_(processes?.some((t) => runsPython(t, 'vault_watcher.py')), 'processo em execução', 'processo não encontrado')
    const sentinel = process_(processes?.some(runsSentinel), 'processo em execução', 'processo não encontrado')
    const tunnel = processes === null
      ? ['unknown', 'não foi possível verificar os processos']
      : processes.some(runsTunnel) ? ['online', 'túnel ativo'] : ['idle', 'nenhum túnel ativo']
    const item = (id, name, [state, detail]) => ({ id, name, state, detail })
    return [
      item('ollama', 'Ollama', api(ollamaUp)),
      item('gateway', 'OpenClaw Gateway', api(gatewayUp)),
      item('vault-watcher', 'Vault Watcher', watcher),
      item('sentinel', 'Sentinela', sentinel),
      item('tunnel', 'Túnel Cloudflare', tunnel),
    ]
  }

  async function ollama(_arg, { signal } = {}) {
    const data = await getJson(psUrl, { signal })
    if (!isObject(data) || !Array.isArray(data.models)) throw new Error('resposta inesperada do Ollama')
    return {
      models: data.models.map((m) => ({
        name: stringOrNull(m?.name),
        sizeVramBytes: finiteOrNull(m?.size_vram),
        contextLength: finiteOrNull(m?.context_length),
        expiresAt: stringOrNull(m?.expires_at),
      })),
    }
  }

  async function readSessions(signal) {
    const data = parseOutput(await runCmd(...SESSIONS_CALL, { signal }))
    if (!isObject(data) || !Array.isArray(data.sessions)) throw new Error('lista de sessões inválida')
    return data.sessions.filter((s) => isObject(s) && typeof s.agentId === 'string')
  }

  function stateOf(session) {
    if (!session) return 'unknown'
    switch (session.status) {
      case 'running': {
        const age = now() - session.updatedAt
        return age >= 0 && age <= WORKING_WINDOW_MS ? 'working' : 'unknown'
      }
      case 'done': return 'idle'
      case 'failed': case 'timeout': case 'killed': return 'error'
      default: return 'unknown'
    }
  }

  async function agents(_arg, { signal } = {}) {
    const [listed, sessionsResult] = await Promise.allSettled([
      runCmd(...AGENTS_CALL, { signal }).then(parseOutput),
      readSessions(signal),
    ])
    if (listed.status === 'rejected') throw listed.reason
    if (!Array.isArray(listed.value)) throw new Error('lista de agentes inválida')
    const latest = new Map()
    if (sessionsResult.status === 'fulfilled') {
      for (const s of sessionsResult.value) {
        if (toIso(s.updatedAt) === null) continue
        const current = latest.get(s.agentId)
        if (!current || s.updatedAt > current.updatedAt) latest.set(s.agentId, s)
      }
    }
    const seen = new Set()
    const unique = listed.value.filter((a) => {
      if (!isObject(a) || typeof a.id !== 'string' || seen.has(a.id)) return false
      seen.add(a.id)
      return true
    })
    return unique.map((a) => {
      const session = latest.get(a.id)
      return {
        id: a.id,
        name: stringOrNull(a.name),
        model: modelName(a.model),
        state: stateOf(session),
        lastActivityAt: session ? toIso(session.updatedAt) : null,
      }
    })
  }

  async function usage(_arg, { signal } = {}) {
    const sessions = await readSessions(signal)
    const groups = new Map()
    const coverage = { sessionsWithTokens: 0, sessionsTotal: 0 }
    for (const s of sessions) {
      const agent = s.agentId
      const model = modelName(s.model) ?? 'unknown'
      const key = `${agent}\u0000${model}`
      let g = groups.get(key)
      if (!g) {
        g = { agent, model, inputTokens: null, outputTokens: null, sessionsWithTokens: 0, sessionsTotal: 0 }
        groups.set(key, g)
      }
      const input = tokenOrNull(s.inputTokens)
      const output = tokenOrNull(s.outputTokens)
      g.sessionsTotal++
      coverage.sessionsTotal++
      if (input !== null) g.inputTokens = (g.inputTokens ?? 0) + input
      if (output !== null) g.outputTokens = (g.outputTokens ?? 0) + output
      if (input !== null || output !== null) {
        g.sessionsWithTokens++
        coverage.sessionsWithTokens++
      }
    }
    const items = [...groups.values()].sort((x, y) => (x.agent === y.agent
      ? (x.model < y.model ? -1 : x.model > y.model ? 1 : 0)
      : (x.agent < y.agent ? -1 : 1)))
    return { items, coverage }
  }

  async function projects() {
    return (await fileApi.projectSpecs()).map(({ slug, head }) => {
      const header = parseHeader(head)
      return {
        slug,
        title: header.title ?? null,
        specStatus: header.status === 'aprovado' || header.status === 'pending_approval' ? header.status : null,
        uiApproved: header.ui_aprovada === 'true',
      }
    })
  }

  async function logs(limit) {
    const entries = []
    for (const source of LOG_SOURCES) {
      const tail = await fileApi.logTail(`${source}.log`, LOG_READ_BYTES)
      if (!tail) continue
      let text = String(tail.text)
      if (tail.truncated) {
        const newline = text.indexOf('\n')
        text = newline === -1 ? '' : text.slice(newline + 1)
      }
      const masked = mask(text.replace(ANSI, ''))
      for (const line of masked.split(/\r?\n/)) {
        if (line.trim() === '') continue
        entries.push({ at: logTimestamp(line), source, level: logLevel(line), text: cutText(line) })
      }
    }
    const instant = (e) => (e.at === null ? -Infinity : Date.parse(e.at))
    entries.sort((x, y) => {
      const a = instant(x)
      const b = instant(y)
      return a < b ? -1 : a > b ? 1 : 0
    })
    return entries.slice(-sanitizeLimit(limit))
  }

  return { services, ollama, agents, projects, logs, usage }
}
