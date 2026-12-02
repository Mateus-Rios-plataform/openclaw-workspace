// Segunda rodada de correções da etapa 2 (contrato v3.4). Valores FICTÍCIOS.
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

const VALOR = 'valorSecreto77'
const CORPO = 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'
const AGORA = Date.parse('2026-12-01T15:00:00.000Z')
const OLLAMA = 'http://127.0.0.1:11434'

const sumiu = (texto, valor = VALOR) => {
  const saida = mask(texto)
  assert.ok(!saida.includes(valor), `vazou em: ${texto} -> ${saida}`)
  return saida
}

// ---------- máscara ----------

test('cookie e authorization em JSON (e com aspas) somem por inteiro', () => {
  for (const texto of [`{"cookie": "sid=${VALOR}"}`, `{"Cookie":"sid=${VALOR}; x=y"}`, `{\\"cookie\\":\\"sid=${VALOR}\\"}`,
    `Cookie: "sid=${VALOR}"`, `{"authorization":"Token ${VALOR}"}`, `{"authorization":"${VALOR}"}`,
    `Authorization: ${VALOR}`, `Authorization: ApiKey ${VALOR}`, `{"set-cookie": "sid=${VALOR}; Path=/"}`]) sumiu(texto)
  assert.ok(sumiu(`{"authorization":"${VALOR}","ok":true}`).includes('"ok":true'))
})

test('nomes em camelCase e passphrase', () => {
  for (const texto of [`{"secretKey":"${VALOR}"}`, `{"privateKey": "${VALOR}"}`, `{"accessKey":"${VALOR}"}`,
    `{"sessionKey":"${VALOR}"}`, `passphrase=${VALOR}`, `{"passphrase": "${VALOR}"}`, `secretKey: ${VALOR}`]) sumiu(texto)
})

test('flags de linha de comando: --secret-key, --access-key, --private-key, --pass, --pwd, --auth e -pSENHA', () => {
  for (const flag of ['--secret-key', '--access-key', '--private-key', '--pass', '--pwd', '--auth']) {
    const saida = sumiu(`iniciando ${flag} ${VALOR} --depois`)
    assert.ok(saida.endsWith('--depois'), `${flag}: ${saida}`)
    sumiu(`iniciando ${flag}=${VALOR} --depois`)
  }
  const mysql = sumiu(`mysql -u root -p${VALOR} banco`)
  assert.ok(mysql.endsWith(' banco') && mysql.includes('-u root'), mysql)
})

test('URL só com usuário (token) também é credencial', () => {
  const saida = sumiu(`clonando https://${VALOR}@exemplo.com/repo`)
  assert.ok(saida.includes('exemplo.com/repo'), saida)
  assert.equal(mask('mandar para fulano@exemplo.com hoje'), 'mandar para fulano@exemplo.com hoje')
  assert.equal(mask('https://exemplo.com/a@b'), 'https://exemplo.com/a@b')
})

test('prefixos: sk_test_, whsec_, ASIA… e Telegram com 8 dígitos', () => {
  for (const [prefixo, corpo] of [['sk_test_', CORPO], ['whsec_', CORPO], ['ASIA', 'IOSFODNN7EXAMPLE'], ['12345678:AA', CORPO]]) {
    const saida = mask(`antes ${prefixo}${corpo} depois`)
    for (let i = 0; i + 6 <= corpo.length; i++) assert.ok(!saida.includes(corpo.slice(i, i + 6)), `sobrou em ${prefixo}: ${saida}`)
    assert.ok(saida.startsWith('antes ') && saida.endsWith(' depois'), saida)
  }
})

test('Basic em base64 só de letras (12+ com maiúscula e minúscula) é credencial; a frase comum não', () => {
  assert.ok(!mask('Authorization: Basic dXNlcjpwYXNzd29yZA').includes('dXNlcjpwYXNzd29yZA'))
  assert.ok(!mask('enviado Basic dXNlcjpwYXNzd29yZA fim').includes('dXNlcjpwYXNzd29yZA'))
  for (const texto of ['Basic authentication required', 'Basic Authentication required', 'o login Basic usa HTTP']) {
    assert.equal(mask(texto), texto)
  }
})

// ---------- app / maskDeep ----------

async function comApp(opcoes, corpo) {
  const allowedHosts = []
  const server = createApp({ allowedHosts, cacheMs: 0, ...opcoes })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const { port } = server.address()
  allowedHosts.push(`127.0.0.1:${port}`)
  const pedir = (caminho) => new Promise((ok, falha) => {
    const req = http.request({ host: '127.0.0.1', port, path: caminho, setHost: false, headers: { Host: `127.0.0.1:${port}` } }, (res) => {
      let texto = ''
      res.on('data', (c) => { texto += c })
      res.on('end', () => ok({ status: res.statusCode, texto }))
    })
    req.setTimeout(5000, () => req.destroy(new Error('sem resposta (travou?)')))
    req.on('error', falha)
    req.end()
  })
  try { await corpo(pedir) } finally { server.closeAllConnections(); server.close() }
}
const base = (projects) => ({
  services: async () => [], ollama: async () => ({ models: [] }), agents: async () => [],
  projects, logs: async () => [], usage: async () => ({ items: [], coverage: {} }),
})

test('maskDeep: número e booleano sob chave sensível, arrays e chaves com segredo', async () => {
  const dados = [{ slug: 'p', password: 12345678, token: true, secrets: { senha: [VALOR, { x: VALOR }] },
    ['sk-or-v1-' + CORPO]: 'ok', livre: 'visivel' }]
  await comApp({ sources: base(async () => dados) }, async (pedir) => {
    const res = await pedir('/api/projects')
    assert.equal(res.status, 200)
    assert.ok(!res.texto.includes('12345678') && !res.texto.includes(VALOR) && !res.texto.includes(CORPO.slice(0, 12)), res.texto)
    assert.ok(!/"token":\s*true/.test(res.texto), res.texto)
    assert.ok(res.texto.includes('visivel'))
  })
})

test('maskDeep: profundidade acima do limite não passa dado; referência compartilhada não trava', async () => {
  let fundo = { folha: VALOR }
  for (let i = 0; i < 45; i++) fundo = { filho: fundo }
  const ciclo = { nome: 'c' }
  ciclo.l = ciclo
  ciclo.r = ciclo
  await comApp({ sources: base(async () => [fundo, ciclo]) }, async (pedir) => {
    const inicio = Date.now()
    const res = await pedir('/api/projects')
    assert.ok(Date.now() - inicio < 4000, 'travou na referência compartilhada')
    assert.ok([200, 502].includes(res.status), String(res.status))
    assert.ok(!res.texto.includes(VALOR), 'dado fundo passou sem máscara')
  })
})

// ---------- io: PATH ----------

test('run: o PATH do filho nunca contém /mnt e só mantém as pastas boas', async (t) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'io-path2-'))
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }))
  const bom = path.join(raiz, 'bom')
  fs.mkdirSync(bom)
  const f = path.join(bom, 'openclaw')
  fs.writeFileSync(f, '#!/bin/bash\necho "$PATH"\n')
  fs.chmodSync(f, 0o755)
  const { run } = createRealIo({ ollamaUrl: OLLAMA, env: { PATH: `/mnt/c/Windows:${bom}:/mnt/d:/usr/bin:/bin:` } })
  const { stdout } = await run('openclaw', ['agents', 'list', '--json'], {})
  const partes = stdout.trim().split(':')
  assert.ok(partes.includes(bom), stdout)
  assert.ok(partes.every((p) => p.startsWith('/') && !p.startsWith('/mnt')), `PATH sujo: ${stdout}`)
  const soMnt = createRealIo({ ollamaUrl: OLLAMA, env: { PATH: '/mnt/c/Windows:/mnt/d' } })
  await assert.rejects(() => soMnt.run('openclaw', ['agents', 'list', '--json'], {}))
})

// ---------- sources ----------

function fontes(comandos) {
  return createRealSources({
    workspace: os.tmpdir(), ollamaUrl: OLLAMA, now: () => AGORA,
    files: { logTail: async () => null, projectSpecs: async () => [] },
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

test('agentes: updatedAt gigante é ignorado sem derrubar; empate vale a primeira sessão', async () => {
  const sources = fontes({
    [AGENTES]: [{ id: 'a', name: 'A', model: 'm' }, { id: 'b', name: 'B', model: 'm' }],
    [SESSOES]: { sessions: [
      { agentId: 'a', status: 'done', updatedAt: 1e20 },
      { agentId: 'b', status: 'done', updatedAt: AGORA - 1000 },
      { agentId: 'b', status: 'failed', updatedAt: AGORA - 1000 }] } })
  const lista = await sources.agents(undefined, {})
  assert.deepEqual(lista.map((a) => [a.id, a.state, a.lastActivityAt]),
    [['a', 'unknown', null], ['b', 'idle', new Date(AGORA - 1000).toISOString()]])
})
