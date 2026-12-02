// Servidor HTTP somente leitura. Ordem das verificações: Host, origem, método, rota.
import http from 'node:http'
import { mask, isSensitiveName, REDACTED } from './mask.mjs'

const SOURCE_ROUTES = new Map([
  ['/api/services', 'services'], ['/api/ollama', 'ollama'], ['/api/agents', 'agents'],
  ['/api/projects', 'projects'], ['/api/logs', 'logs'], ['/api/usage', 'usage'],
])
const DEFAULT_LIMIT = 100
const MAX_LIMIT = 500
const MAX_DEPTH = 32
const MAX_NODES = 50_000

/**
 * `sensitive`: o nome de algum campo acima indica segredo; todo valor abaixo dele some.
 * `state.path` guarda os objetos do caminho atual (ciclo vira `null`) e `state.nodes` limita o total de
 * visitas, para que uma referência compartilhada não gere custo (nem saída) exponencial.
 */
function maskDeep(value, state = { path: new Set(), nodes: 0 }, depth = 0, sensitive = false) {
  if (typeof value === 'string') return sensitive && value !== '' ? REDACTED : mask(value)
  if (value === null || value === undefined) return value
  if (typeof value !== 'object') return sensitive && (typeof value === 'number' || typeof value === 'boolean') ? REDACTED : value
  if (depth >= MAX_DEPTH || state.path.has(value) || ++state.nodes > MAX_NODES) return null
  state.path.add(value)
  try {
    if (Array.isArray(value)) return value.map((v) => maskDeep(v, state, depth + 1, sensitive))
    return Object.fromEntries(Object.entries(value)
      .map(([k, v]) => [mask(k), maskDeep(v, state, depth + 1, sensitive || isSensitiveName(k))]))
  } finally {
    state.path.delete(value)
  }
}

function parseLimit(query) {
  const raw = new URLSearchParams(query).get('limit')
  if (raw === null || !/^\d+$/.test(raw)) return DEFAULT_LIMIT
  const n = Number(raw)
  return n >= 1 ? Math.min(n, MAX_LIMIT) : DEFAULT_LIMIT
}

const countHeader = (rawHeaders, name) => rawHeaders.filter((h, i) => i % 2 === 0 && h.toLowerCase() === name).length

export function createApp({ sources, allowedHosts, sourceTimeoutMs = 15000, cacheMs = 3000 }) {
  const inflight = new Map()
  const cache = new Map()

  function send(req, res, status, payload, extra = {}) {
    if (res.headersSent) return
    const body = JSON.stringify(payload)
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    })
    res.end(req.method === 'HEAD' ? undefined : body)
  }

  async function callSource(name, arg) {
    const controller = new AbortController()
    let timer
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort()
        reject(new Error('timeout'))
      }, sourceTimeoutMs)
    })
    const call = Promise.resolve().then(() => sources[name](arg, { signal: controller.signal }))
    call.catch(() => {})
    try {
      return maskDeep(await Promise.race([call, timeout]))
    } finally {
      clearTimeout(timer)
    }
  }

  /** Pedidos simultâneos à mesma fonte (e mesmo limit) compartilham uma chamada; só sucesso entra no cache. */
  function fetchSource(name, arg) {
    const key = `${name}:${arg ?? ''}`
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < cacheMs) return Promise.resolve(hit.value)
    let pending = inflight.get(key)
    if (!pending) {
      pending = callSource(name, arg)
      inflight.set(key, pending)
      pending.then(
        (value) => {
          inflight.delete(key)
          if (cacheMs > 0) cache.set(key, { at: Date.now(), value })
        },
        () => inflight.delete(key),
      )
    }
    return pending
  }

  async function handle(req, res) {
    const hosts = Array.isArray(allowedHosts) ? allowedHosts : []
    const host = req.headers.host
    if (countHeader(req.rawHeaders, 'host') !== 1 || typeof host !== 'string' || !hosts.includes(host.toLowerCase())) {
      return send(req, res, 403, { error: 'forbidden' })
    }
    const origin = req.headers.origin
    if (countHeader(req.rawHeaders, 'origin') > 1) return send(req, res, 403, { error: 'forbidden' })
    if (origin !== undefined && !hosts.some((h) => origin === `http://${h}`)) {
      return send(req, res, 403, { error: 'forbidden' })
    }
    const site = req.headers['sec-fetch-site']
    if (site !== undefined && site !== 'same-origin' && site !== 'none') return send(req, res, 403, { error: 'forbidden' })
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(req, res, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD' })
    }
    const url = req.url ?? '/'
    const q = url.indexOf('?')
    const pathname = q === -1 ? url : url.slice(0, q)
    const query = q === -1 ? '' : url.slice(q + 1)
    const generatedAt = () => new Date().toISOString()
    if (pathname === '/api/health') return send(req, res, 200, { generatedAt: generatedAt(), data: { ok: true } })
    const name = SOURCE_ROUTES.get(pathname)
    if (!name) return send(req, res, 404, { error: 'not_found' })
    try {
      const data = await fetchSource(name, name === 'logs' ? parseLimit(query) : undefined)
      return send(req, res, 200, { generatedAt: generatedAt(), data })
    } catch {
      return send(req, res, 502, { error: 'source_unavailable' })
    }
  }

  return http.createServer((req, res) => {
    handle(req, res).catch(() => {
      try {
        send(req, res, 500, { error: 'internal_error' })
      } catch {
        res.destroy()
      }
    })
  })
}
