// Único módulo que fala com processos e rede. Só as chamadas e as origens permitidas pelo contrato.
import { execFile } from 'node:child_process'
import http from 'node:http'
import { URL } from 'node:url'

const GATEWAY_ORIGIN = 'http://127.0.0.1:18789'
const ALLOWED_CALLS = [
  ['ps', '-eo', 'pid=,args='],
  ['openclaw', 'agents', 'list', '--json'],
  ['openclaw', 'sessions', '--all-agents', '--json'],
]
const CHILD_ENV_KEYS = ['PATH', 'HOME', 'LANG', 'LC_ALL']

// Só pastas absolutas, sem `.`/`..` e fora de /mnt (Windows montado): vazias e relativas valem como a pasta atual.
function isSafePathDir(dir) {
  if (!dir.startsWith('/')) return false
  const parts = dir.split('/').filter(Boolean)
  return !parts.some((p) => p === '.' || p === '..') && parts[0] !== 'mnt'
}

function childEnv(env) {
  const out = {}
  for (const [key, value] of Object.entries(env ?? {})) {
    if (typeof value !== 'string') continue
    if (key === 'PATH') {
      const safe = value.split(':').filter(isSafePathDir).join(':')
      if (safe !== '') out.PATH = safe
    } else if (CHILD_ENV_KEYS.includes(key) || key.startsWith('OPENCLAW_')) out[key] = value
  }
  return out
}

function isAllowedCall(cmd, args) {
  if (!Array.isArray(args)) return false
  const call = [cmd, ...args]
  return ALLOWED_CALLS.some((ok) => ok.length === call.length && ok.every((part, i) => part === call[i]))
}

function execAllowed(cmd, args, signal, { env, timeoutMs, maxBuffer }) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('aborted'))
    let settled = false
    let child
    let timer
    let received = 0
    const finish = (ok, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      if (!ok && child) {
        child.kill('SIGKILL')
        // um neto pode manter o cano aberto; soltar os streams evita esperar por ele
        child.stdout?.destroy()
        child.stderr?.destroy()
      }
      if (ok) resolve(value)
      else reject(value)
    }
    const onAbort = () => finish(false, new Error('aborted'))
    const count = (chunk) => {
      received += chunk.length
      if (received > maxBuffer) finish(false, new Error('output too large'))
    }
    try {
      child = execFile(cmd, args, { env, maxBuffer, encoding: 'utf8', windowsHide: true }, (error, stdout) => {
        if (error) finish(false, error)
        else finish(true, { stdout })
      })
    } catch (error) {
      return reject(error)
    }
    child.stdout?.on('data', count)
    child.stderr?.on('data', count)
    timer = setTimeout(() => finish(false, new Error('timeout')), timeoutMs)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function httpGet(rawUrl, signal, { origins, timeoutMs, maxBytes, wantBody }) {
  return new Promise((resolve, reject) => {
    let target
    try {
      target = new URL(String(rawUrl))
    } catch {
      return reject(new Error('url inválida'))
    }
    if (target.protocol !== 'http:' || target.username || target.password || !origins.has(target.origin)) {
      return reject(new Error('origem não permitida'))
    }
    if (signal?.aborted) return reject(new Error('aborted'))
    let settled = false
    let req
    let timer
    const finish = (ok, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      if (!ok || !wantBody) req?.destroy()
      if (ok) resolve(value)
      else reject(value)
    }
    const onAbort = () => finish(false, new Error('aborted'))
    timer = setTimeout(() => finish(false, new Error('timeout')), timeoutMs)
    signal?.addEventListener('abort', onAbort, { once: true })
    req = http.request({
      hostname: target.hostname,
      port: target.port || 80,
      path: target.pathname + target.search,
      method: 'GET',
      agent: false,
      headers: { Accept: 'application/json' },
    }, (res) => {
      const status = res.statusCode ?? 0
      if (!wantBody) return finish(true, { status })
      if (status < 200 || status >= 300) return finish(false, new Error(`status ${status}`))
      if (Number(res.headers['content-length']) > maxBytes) return finish(false, new Error('body too large'))
      const chunks = []
      let size = 0
      res.on('data', (chunk) => {
        size += chunk.length
        if (size > maxBytes) return finish(false, new Error('body too large'))
        chunks.push(chunk)
      })
      res.on('end', () => finish(true, { status, body: Buffer.concat(chunks) }))
      res.on('error', (error) => finish(false, error))
      res.on('close', () => finish(false, new Error('connection closed')))
    })
    req.on('error', (error) => finish(false, error))
    req.end()
  })
}

export function createRealIo({
  ollamaUrl, env = process.env, runTimeoutMs = 8000, runMaxBuffer = 5_000_000,
  fetchTimeoutMs = 3000, fetchMaxBytes = 1_000_000,
}) {
  const origins = new Set([GATEWAY_ORIGIN])
  try {
    origins.add(new URL(ollamaUrl).origin)
  } catch {
    // sem origem válida do Ollama: só o gateway local fica permitido
  }
  const runOptions = { env: childEnv(env), timeoutMs: runTimeoutMs, maxBuffer: runMaxBuffer }
  const getOptions = { origins, timeoutMs: fetchTimeoutMs, maxBytes: fetchMaxBytes }

  async function run(cmd, args, { signal } = {}) {
    if (!isAllowedCall(cmd, args)) throw new Error('comando não permitido')
    return execAllowed(cmd, args, signal, runOptions)
  }

  async function fetchJson(url, { signal } = {}) {
    const { body } = await httpGet(url, signal, { ...getOptions, wantBody: true })
    return JSON.parse(body.toString('utf8'))
  }

  async function probe(url, { signal } = {}) {
    try {
      const { status } = await httpGet(url, signal, { ...getOptions, wantBody: false })
      return status >= 200 && status < 300
    } catch {
      return false
    }
  }

  return { run, fetchJson, probe }
}
