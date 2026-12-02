// Rotas e segurança do servidor HTTP. Fontes falsas; dados fictícios.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import net from 'node:net'
import { createApp } from '../../server/app.mjs'

const CORPO = 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'
const SEGREDO = 'sk-or-v1-' + CORPO
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))

/** Cada fonte é chamada como fonte(arg, { signal }); registramos [nome] ou [nome, arg]. */
function fontes(extra = {}) {
  const chamadas = []
  const contextos = []
  const base = {
    services: async () => [{ id: 'ollama', name: 'Ollama', state: 'online', detail: 'ok' }],
    ollama: async () => ({ models: [{ name: 'm', sizeVramBytes: 1, contextLength: 8192, expiresAt: null }] }),
    agents: async () => [{ id: 'coder', name: 'Coder', model: 'x', state: 'idle', lastActivityAt: null }],
    projects: async () => [{ slug: 'p', title: null, specStatus: 'aprovado', uiApproved: false }],
    logs: async () => [{ at: null, source: 'boot', level: 'info', text: 'linha' }],
    usage: async () => ({ items: [], coverage: { sessionsWithTokens: 0, sessionsTotal: 0 } }),
    ...extra,
  }
  const sources = {}
  for (const [nome, fn] of Object.entries(base)) {
    sources[nome] = async (arg, ctx) => {
      chamadas.push(arg === undefined ? [nome] : [nome, arg])
      contextos.push(ctx)
      return fn(arg, ctx)
    }
  }
  return { sources, chamadas, contextos }
}

/** Sobe o app numa porta livre, roda o teste e SEMPRE fecha o servidor. */
async function comServidor(opcoes, corpo) {
  const allowedHosts = []
  const server = createApp({ allowedHosts, cacheMs: 0, ...opcoes })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const { port } = server.address()
  allowedHosts.push(`127.0.0.1:${port}`, `localhost:${port}`)
  const pedir = (caminho, { method = 'GET', host = `127.0.0.1:${port}`, headers = {} } = {}) =>
    new Promise((ok, falha) => {
      // setHost: false é necessário para o Node enviar um Host vazio de verdade
      const req = http.request({ host: '127.0.0.1', port, path: caminho, method, setHost: false,
        headers: { Host: host, ...headers } }, (res) => {
        let texto = ''
        res.setEncoding('utf8')
        res.on('data', (c) => { texto += c })
        res.on('end', () => ok({ status: res.statusCode, headers: res.headers, texto, json: () => JSON.parse(texto) }))
      })
      req.setTimeout(5000, () => req.destroy(new Error('sem resposta')))
      req.on('error', falha)
      req.end()
    })
  try { await corpo(pedir, port) } finally { server.closeAllConnections(); server.close() }
}

function segura(res) {
  assert.equal(res.headers['access-control-allow-origin'], undefined)
  assert.equal(res.headers['cache-control'], 'no-store')
  assert.equal(res.headers['x-content-type-options'], 'nosniff')
}

test('todas as rotas respondem { generatedAt, data } com o dado da fonte certa', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir) => {
    assert.deepEqual((await pedir('/api/health')).json().data, { ok: true })
    for (const nome of ['services', 'ollama', 'agents', 'projects', 'logs', 'usage']) {
      chamadas.length = 0
      const res = await pedir(`/api/${nome}`)
      assert.equal(res.status, 200, nome)
      assert.match(res.headers['content-type'], /^application\/json; charset=utf-8/)
      const corpo = res.json()
      assert.deepEqual(Object.keys(corpo).sort(), ['data', 'generatedAt'], nome)
      assert.equal(new Date(corpo.generatedAt).toISOString(), corpo.generatedAt)
      assert.deepEqual(chamadas.map(([c]) => c), [nome])
      assert.deepEqual(corpo.data, await sources[nome](100), nome)
      segura(res)
    }
  })
})

test('a rota de saúde não consulta nenhuma fonte', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir) => {
    await pedir('/api/health')
    assert.deepEqual(chamadas, [])
  })
})

test('limit: padrão 100, máximo 500 e valores inválidos viram 100', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir) => {
    for (const [consulta, esperado] of [['', 100], ['?limit=7', 7], ['?limit=500', 500], ['?limit=99999', 500],
      ['?limit=0', 100], ['?limit=-5', 100], ['?limit=abc', 100], ['?limit=2.5', 100], ['?limit=', 100]]) {
      chamadas.length = 0
      assert.equal((await pedir(`/api/logs${consulta}`)).status, 200)
      assert.deepEqual(chamadas, [['logs', esperado]], consulta)
    }
  })
})

test('todo texto de qualquer resposta é mascarado, em qualquer profundidade', async () => {
  const sujo = `valor ${SEGREDO} fim`
  const { sources } = fontes({
    services: async () => [{ id: 'ollama', name: sujo, state: 'online', detail: sujo }],
    ollama: async () => ({ models: [{ name: sujo, expiresAt: sujo }] }),
    agents: async () => [{ id: 'a', name: sujo, model: sujo, state: 'idle', lastActivityAt: null }],
    projects: async () => [{ slug: sujo, title: sujo, specStatus: null, uiApproved: false }],
    logs: async () => [{ at: null, source: sujo, level: 'info', text: sujo }],
    usage: async () => ({ items: [{ agent: sujo, model: sujo }], coverage: { nota: [[sujo]] } }),
  })
  await comServidor({ sources }, async (pedir) => {
    for (const nome of ['services', 'ollama', 'agents', 'projects', 'logs', 'usage']) {
      const res = await pedir(`/api/${nome}`)
      assert.equal(res.status, 200, nome)
      for (let i = 0; i + 6 <= CORPO.length; i++) assert.ok(!res.texto.includes(CORPO.slice(i, i + 6)), nome)
      assert.ok(res.texto.includes('valor ') && res.texto.includes(' fim'), nome)
    }
  })
})

test('números, booleanos e null continuam com o mesmo tipo', async () => {
  const dado = { items: [{ agent: 'a', inputTokens: 5511987654321, outputTokens: null }], coverage: { ok: true } }
  const { sources } = fontes({ usage: async () => dado })
  await comServidor({ sources }, async (pedir) => {
    assert.deepEqual((await pedir('/api/usage')).json().data, dado)
  })
})

test('Host fora da lista (inclusive vazio) dá 403 sem consultar nenhuma fonte', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir, port) => {
    for (const host of ['site-malicioso.example', `site-malicioso.example:${port}`, '127.0.0.1', 'localhost',
      `127.0.0.1:${port + 1}`, `127.0.0.1.nip.io:${port}`, '']) {
      for (const rota of ['/api/logs', '/api/health', '/nao-existe']) {
        const res = await pedir(rota, { host })
        assert.equal(res.status, 403, `"${host}" ${rota}`)
        segura(res)
      }
    }
    assert.deepEqual(chamadas, [])
    assert.equal((await pedir('/api/health', { host: `localhost:${port}` })).status, 200)
  })
})

test('pedidos de outra origem dão 403 sem consultar fontes', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir, port) => {
    for (const headers of [{ Origin: 'http://site-malicioso.example' }, { Origin: 'null' },
      { Origin: `http://127.0.0.1:${port + 1}` }, { Origin: `https://127.0.0.1:${port}` },
      { 'Sec-Fetch-Site': 'cross-site' }, { 'Sec-Fetch-Site': 'same-site' },
      { Origin: 'http://site-malicioso.example', 'Sec-Fetch-Site': 'cross-site' }]) {
      const res = await pedir('/api/agents', { headers })
      assert.equal(res.status, 403, JSON.stringify(headers))
      segura(res)
    }
    assert.deepEqual(chamadas, [])
    for (const headers of [{}, { Origin: `http://127.0.0.1:${port}` }, { Origin: `http://localhost:${port}` },
      { 'Sec-Fetch-Site': 'same-origin' }, { 'Sec-Fetch-Site': 'none' }]) {
      assert.equal((await pedir('/api/agents', { headers })).status, 200, JSON.stringify(headers))
    }
  })
})

test('ordem das verificações: Host, origem, método e só então a rota', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir, port) => {
    assert.equal((await pedir('/api/agents', { method: 'POST', host: 'x.example' })).status, 403)
    assert.equal((await pedir('/api/agents', { method: 'POST', headers: { Origin: 'http://x.example' } })).status, 403)
    assert.equal((await pedir('/api/agents', { method: 'POST' })).status, 405)
    assert.equal((await pedir('/nao-existe', { method: 'POST' })).status, 405)
    assert.equal((await pedir('/nao-existe')).status, 404)
    assert.deepEqual(chamadas, [])
  })
})

test('somente GET e HEAD; HEAD sem corpo; escrita não consulta fontes', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir) => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      const res = await pedir('/api/agents', { method })
      assert.equal(res.status, 405, method)
      segura(res)
    }
    assert.deepEqual(chamadas, [])
    const head = await pedir('/api/health', { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.equal(head.texto, '')
  })
})

test('rota desconhecida dá 404', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir) => {
    for (const rota of ['/', '/api', '/api/', '/api/nada', '/api/health/x', '/api/../.env', '/.env',
      '/api/__proto__', '/api/constructor', '/api/toString']) {
      const res = await pedir(rota)
      assert.equal(res.status, 404, rota)
      segura(res)
    }
    assert.deepEqual(chamadas, [])
  })
})

test('fonte que falha dá 502 sem vazar a causa e sem escrever em stdout, stderr ou console', async (t) => {
  const escritas = []
  for (const alvo of [process.stdout, process.stderr]) {
    t.mock.method(alvo, 'write', (dado) => { escritas.push(String(dado)); return true })
  }
  for (const nome of ['log', 'error', 'warn', 'info', 'debug']) {
    t.mock.method(console, nome, (...a) => { escritas.push(a.join(' ')) })
  }
  const { sources } = fontes({ agents: async () => { throw new Error(`falha em /home/<USUARIO>/.env token=${SEGREDO}`) } })
  await comServidor({ sources }, async (pedir) => {
    const res = await pedir('/api/agents')
    assert.equal(res.status, 502)
    assert.deepEqual(res.json(), { error: 'source_unavailable' })
    segura(res)
    assert.equal((await pedir('/api/health')).status, 200, 'o servidor continua de pé')
  })
  const suspeitas = escritas.filter((e) => /falha em|\.env|token=|sk-/.test(e))
  assert.deepEqual(suspeitas, [])
})

test('fonte que não responde dá 502 no tempo limite e recebe o sinal de cancelamento', async () => {
  const { sources, contextos } = fontes({ usage: () => new Promise(() => {}) })
  await comServidor({ sources, sourceTimeoutMs: 200 }, async (pedir) => {
    const inicio = Date.now()
    const res = await pedir('/api/usage')
    assert.equal(res.status, 502)
    assert.deepEqual(res.json(), { error: 'source_unavailable' })
    assert.ok(Date.now() - inicio < 3000)
    assert.ok(contextos[0].signal instanceof AbortSignal)
    assert.equal(contextos[0].signal.aborted, true)
  })
})

test('pedidos simultâneos à mesma fonte compartilham uma chamada', async () => {
  const { sources, chamadas } = fontes({ agents: async () => { await dormir(250); return [] },
    logs: async () => { await dormir(250); return [] } })
  await comServidor({ sources }, async (pedir) => {
    const respostas = await Promise.all(Array.from({ length: 12 }, () => pedir('/api/agents')))
    assert.ok(respostas.every((r) => r.status === 200))
    assert.equal(chamadas.length, 1)
    // limit diferente é outra consulta
    chamadas.length = 0
    await Promise.all([pedir('/api/logs?limit=5'), pedir('/api/logs?limit=6'), pedir('/api/logs?limit=5')])
    assert.deepEqual(chamadas.map(([, l]) => l).sort(), [5, 6])
  })
})

test('cache de sucesso por cacheMs; falha nunca fica em cache', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources, cacheMs: 300 }, async (pedir) => {
    for (let i = 0; i < 3; i++) await pedir('/api/projects')
    assert.equal(chamadas.length, 1)
    await dormir(450)
    await pedir('/api/projects')
    assert.equal(chamadas.length, 2)
  })
  let falhas = 1
  const instavel = fontes({ usage: async () => { if (falhas-- > 0) throw new Error('x'); return { items: [], coverage: {} } } })
  await comServidor({ sources: instavel.sources, cacheMs: 5000 }, async (pedir) => {
    assert.equal((await pedir('/api/usage')).status, 502)
    assert.equal((await pedir('/api/usage')).status, 200)
    assert.equal(instavel.chamadas.length, 2)
  })
})

test('Host repetido e Origin vazio são recusados (HTTP cru) sem chamar fonte', async () => {
  const { sources, chamadas } = fontes()
  await comServidor({ sources }, async (pedir, port) => {
    const cru = (cabecalhos) => new Promise((ok, falha) => {
      const sock = net.connect(port, '127.0.0.1', () => sock.write(`GET /api/agents HTTP/1.1\r\n${cabecalhos}Connection: close\r\n\r\n`))
      let texto = ''
      sock.setTimeout(5000, () => sock.destroy(new Error('sem resposta')))
      sock.on('data', (c) => { texto += c })
      sock.on('end', () => ok(Number(texto.split(' ')[1])))
      sock.on('error', falha)
    })
    const h = `127.0.0.1:${port}`
    assert.equal(await cru(`Host: ${h}\r\n`), 200, 'pedido normal')
    chamadas.length = 0
    assert.equal(await cru(`Host: ${h}\r\nHost: ${h}\r\n`), 403, 'Host repetido')
    assert.equal(await cru(`Host: ${h}\r\nOrigin: \r\n`), 403, 'Origin vazio')
    assert.deepEqual(chamadas, [], 'chamou fonte em pedido recusado')
  })
})
