// Correções pedidas pelas revisões da etapa 2 (contrato v3.3). Valores FICTÍCIOS.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mask } from '../../server/mask.mjs'
import { createApp } from '../../server/app.mjs'
import { createRealIo } from '../../server/io.mjs'
import { createRealSources } from '../../server/sources.mjs'

const CORPO = 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'
const CORPO_URL = 'Zq7-Xv9_Kp2-Lm4_Nt6-Rw8_Ys1-Bd3_Fg5'
const VALOR = 'valorSecreto77'
const AGORA = Date.parse('2026-12-01T15:00:00.000Z')
const OLLAMA = 'http://127.0.0.1:11434'
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))

function semPedaco(saida, corpo, contexto) {
  for (let i = 0; i + 6 <= corpo.length; i++) {
    assert.ok(!saida.includes(corpo.slice(i, i + 6)), `sobrou "${corpo.slice(i, i + 6)}" em ${contexto} -> ${saida}`)
  }
}

// ---------- máscara ----------

test('telefone com hífen, ponto ou espaço entre todos os blocos: só os 4 últimos dígitos', () => {
  for (const texto of ['+55-11-98765-4321', '+55 11 9 8765-4321', '11.98765.4321', '+55.11.98765.4321',
    '+55 (11) 9 8765-4321', '55-11-9-8765-4321', '+55-11-9 8765 4321']) {
    const saida = mask(`enviado para ${texto} ok`)
    assert.ok(saida.startsWith('enviado para ') && saida.endsWith(' ok'), saida)
    const miolo = saida.slice('enviado para '.length, saida.length - ' ok'.length)
    assert.ok(miolo.replace(/\D/g, '').length <= 4, `sobraram dígitos em ${texto} -> ${saida}`)
    assert.ok(!/\d{5}/.test(miolo), saida)
  }
})

test('JSON escapado (resposta de API dentro de outra string): o valor some', () => {
  for (const texto of [`{\\"password\\":\\"${VALOR}\\"}`, `{\\"api_key\\": \\"${VALOR}\\", \\"ok\\": true}`,
    `{\\"token\\":\\"${VALOR}\\"}`, `"{\\"senha\\":\\"${VALOR}\\"}"`]) {
    const saida = mask(texto)
    semPedaco(saida, VALOR, texto)
  }
  assert.ok(mask(`{\\"api_key\\": \\"${VALOR}\\", \\"ok\\": true}`).includes('\\"ok\\": true'))
})

test('mais formatos de chave por prefixo somem por inteiro', () => {
  for (const chave of ['sk_live_' + CORPO, 'rk_live_' + CORPO, 'AKIA' + 'IOSFODNN7EXAMPLE', 'glpat-' + CORPO_URL,
    'xapp-1-' + CORPO_URL, 'npm_' + CORPO, '123456789:AA' + CORPO_URL]) {
    const saida = mask(`antes ${chave} depois`)
    semPedaco(saida, chave.replace(/^[^A-Za-z0-9]*/, '').slice(-24), chave.slice(0, 10))
    assert.ok(saida.startsWith('antes ') && saida.endsWith(' depois'), saida)
  }
})

test('mais campos, cabeçalhos e flags de linha de comando', () => {
  for (const texto of [`aws_secret_access_key = ${VALOR}`, `DB_PASS=${VALOR}`, `pwd=${VALOR}`, `{"pass":"${VALOR}"}`,
    `cohere_key=${VALOR}`, `Authorization: Token ${VALOR}`, `Cookie: sid=${VALOR}; x=1`, `Set-Cookie: sid=${VALOR}; Path=/`,
    `iniciando --token ${VALOR} --x`, `iniciando --password ${VALOR}`, `redis://:${VALOR}@host:6379`]) {
    semPedaco(mask(texto), VALOR, texto)
  }
  assert.ok(mask(`iniciando --token ${VALOR} --x`).endsWith('--x'))
})

test('Bearer: 7 caracteres ainda é texto comum, 8 já é credencial', () => {
  assert.equal(mask('Bearer abc1234'), 'Bearer abc1234')
  assert.ok(!mask('Bearer abc12345').includes('abc12345'))
})

test('texto comum continua idêntico depois das regras novas', () => {
  for (const texto of ['compass: north', 'o prefixo sk_live_ é do Stripe', 'cookie banner exibido', 'npm install concluído',
    'passou em 12 testes', 'pwd é um comando']) assert.equal(mask(texto), texto)
})

test('custo linear: END de chave privada repetido não é quadrático', () => {
  const entrada = '-----END X PRIVATE KEY-----\n'.repeat(9000)
  const inicio = process.hrtime.bigint()
  mask(entrada)
  const ms = Number(process.hrtime.bigint() - inicio) / 1e6
  assert.ok(ms < 40, `levou ${ms.toFixed(0)} ms`)
})

// ---------- app ----------

async function comApp(opcoes, corpo) {
  const allowedHosts = []
  const server = createApp({ allowedHosts, ...opcoes })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const { port } = server.address()
  allowedHosts.push(`127.0.0.1:${port}`, `localhost:${port}`)
  const pedir = (caminho, host = `127.0.0.1:${port}`) => new Promise((ok, falha) => {
    const req = http.request({ host: '127.0.0.1', port, path: caminho, setHost: false, headers: { Host: host } }, (res) => {
      let texto = ''
      res.on('data', (c) => { texto += c })
      res.on('end', () => ok({ status: res.statusCode, texto }))
    })
    req.setTimeout(5000, () => req.destroy(new Error('sem resposta')))
    req.on('error', falha)
    req.end()
  })
  try { await corpo(pedir, port) } finally { server.closeAllConnections(); server.close() }
}

const base = (extra = {}) => ({
  services: async () => [], ollama: async () => ({ models: [] }), agents: async () => [],
  projects: async () => [], logs: async () => [], usage: async () => ({ items: [], coverage: {} }), ...extra,
})

test('app: maskDeep também olha o NOME da chave', async () => {
  const sources = base({ projects: async () => [{ slug: 'p', password: VALOR, aninhado: { api_key: VALOR, ok: 'visivel' } }] })
  await comApp({ sources, cacheMs: 0 }, async (pedir) => {
    const res = await pedir('/api/projects')
    assert.equal(res.status, 200)
    assert.ok(!res.texto.includes(VALOR), res.texto)
    assert.ok(res.texto.includes('visivel'))
  })
})

test('app: cacheMs 0 desliga o cache; Host em maiúsculas é aceito', async () => {
  let chamadas = 0
  const sources = base({ agents: async () => { chamadas++; return [] } })
  await comApp({ sources, cacheMs: 0 }, async (pedir, port) => {
    await pedir('/api/agents')
    await pedir('/api/agents')
    assert.equal(chamadas, 2)
    assert.equal((await pedir('/api/health', `LOCALHOST:${port}`)).status, 200)
  })
})

test('app: cada pedido encerra os seus temporizadores (nada fica vivo depois da resposta)', async () => {
  const sources = base()
  await comApp({ sources, cacheMs: 0, sourceTimeoutMs: 60000 }, async (pedir) => {
    const antes = process.getActiveResourcesInfo().filter((r) => r === 'Timeout').length
    for (let i = 0; i < 10; i++) await pedir('/api/agents')
    await dormir(50)
    const depois = process.getActiveResourcesInfo().filter((r) => r === 'Timeout').length
    assert.ok(depois - antes < 3, `temporizadores sobrando: ${depois - antes}`)
  })
})

// ---------- sources ----------

function fontes({ comandos = {}, logs = {} } = {}) {
  return createRealSources({
    workspace: os.tmpdir(), ollamaUrl: OLLAMA, now: () => AGORA,
    files: { logTail: async (nome) => logs[nome] ?? null, projectSpecs: async () => [] },
    run: async (cmd, args) => {
      const chave = [cmd, ...args].join(' ')
      if (!(chave in comandos)) throw new Error('falhou')
      return { stdout: JSON.stringify(comandos[chave]) }
    },
    fetchJson: async () => { throw new Error('sem rede') },
    probe: async () => false,
  })
}
const AGENTES = 'openclaw agents list --json'
const SESSOES = 'openclaw sessions --all-agents --json'

test('agentes: model como objeto usa model.primary; ids repetidos viram um só', async () => {
  const sources = fontes({ comandos: {
    [AGENTES]: [{ id: 'a', name: 'A', model: { primary: 'google/gemini' } }, { id: 'a', name: 'A2', model: 'x' }, { id: 'b', name: 'B', model: { primary: 7 } }],
    [SESSOES]: { sessions: [] } } })
  const lista = await sources.agents(undefined, {})
  assert.deepEqual(lista.map((a) => [a.id, a.name, a.model]), [['a', 'A', 'google/gemini'], ['b', 'B', null]])
})

test('agentes: running com horário no futuro NÃO é working', async () => {
  const sources = fontes({ comandos: {
    [AGENTES]: [{ id: 'a', name: 'A', model: 'm' }],
    [SESSOES]: { sessions: [{ agentId: 'a', status: 'running', updatedAt: AGORA + 5000 * 1000 }] } } })
  assert.equal((await sources.agents(undefined, {}))[0].state, 'unknown')
})

test('uso: model objeto usa model.primary, token negativo é ignorado, sessão sem agentId some', async () => {
  const sources = fontes({ comandos: { [SESSOES]: { sessions: [
    { agentId: 'a', model: { primary: 'm1' }, inputTokens: 10, outputTokens: -5, updatedAt: AGORA },
    { agentId: 'a', model: 'm1', inputTokens: 5, outputTokens: 2, updatedAt: AGORA },
    { model: 'm1', inputTokens: 999, updatedAt: AGORA }] } } })
  const { items, coverage } = await sources.usage(undefined, {})
  assert.deepEqual(items, [{ agent: 'a', model: 'm1', inputTokens: 15, outputTokens: 2, sessionsWithTokens: 2, sessionsTotal: 2 }])
  assert.deepEqual(coverage, { sessionsWithTokens: 2, sessionsTotal: 2 })
})

test('logs: data impossível vira null (nunca é "corrigida" para outro dia)', async () => {
  const sources = fontes({ logs: { 'boot.log': { truncated: false,
    text: '2026-02-31 10:00:00Z dia impossível\n2026-12-01T24:00:00Z hora impossível\n2026-12-01T10:00:00Z normal\n' } } })
  const linhas = await sources.logs(100, {})
  assert.deepEqual(linhas.map((l) => l.at), [null, null, '2026-12-01T10:00:00.000Z'])
})

// ---------- io ----------

test('run: PATH do filho só tem pastas absolutas fora de /mnt; vazias, relativas e /mnt são descartadas', async (t) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'io-path-'))
  const cwdAntes = process.cwd()
  t.after(() => { process.chdir(cwdAntes); fs.rmSync(raiz, { recursive: true, force: true }) })
  const bom = path.join(raiz, 'bom')
  fs.mkdirSync(bom)
  fs.mkdirSync(path.join(raiz, 'rel'))
  const marca = path.join(raiz, 'executou-relativo')
  const escrever = (dir, corpo) => { const f = path.join(dir, 'openclaw'); fs.writeFileSync(f, `#!/bin/bash\n${corpo}\n`); fs.chmodSync(f, 0o755) }
  escrever(path.join(raiz, 'rel'), `touch "${marca}"; echo '[]'`)
  escrever(bom, 'echo "$PATH" >&2; echo \'[]\'')
  process.chdir(raiz)
  const { run } = createRealIo({ ollamaUrl: OLLAMA, env: { PATH: `rel:.::/mnt/c/Windows/System32:${bom}:/usr/bin:/bin` } })
  const { stdout } = await run('openclaw', ['agents', 'list', '--json'], {})
  assert.equal(stdout.trim(), '[]')
  assert.equal(fs.existsSync(marca), false, 'executou um openclaw de pasta relativa')
})

test('fetchJson e probe recusam URL com usuário e senha, sem acessar a rede', async (t) => {
  const acessos = []
  const srv = http.createServer((q, r) => { acessos.push(q.url); r.end('{"ok":true}') })
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
  t.after(() => { srv.closeAllConnections(); srv.close() })
  const url = `http://127.0.0.1:${srv.address().port}`
  const { fetchJson, probe } = createRealIo({ ollamaUrl: url })
  const comCredencial = url.replace('http://', 'http://usuario:senha@')
  await assert.rejects(() => fetchJson(`${comCredencial}/api/tags`, {}))
  assert.equal(await probe(`${comCredencial}/api/tags`, {}), false)
  assert.deepEqual(acessos, [])
})
