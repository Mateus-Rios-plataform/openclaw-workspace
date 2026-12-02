// O processo de verdade, com servidores e programas FALSOS. Nunca toca no sistema real
// (não chama /api/services, que olharia o gateway real).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const INDEX = fileURLToPath(new URL('../../server/index.mjs', import.meta.url))
const CANARIO = 'CANARIO-NAO-PODE-APARECER'
const SEGREDO = 'sk-or-v1-' + 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'

const temComando = (c) => { try { execFileSync('which', [c], { stdio: 'ignore' }); return true } catch { return false } }

function pedir(porta, caminho, host) {
  return new Promise((ok, falha) => {
    const req = http.request({ host: '127.0.0.1', port: porta, path: caminho, setHost: false, headers: { Host: host } }, (res) => {
      let texto = ''
      res.on('data', (c) => { texto += c })
      res.on('end', () => ok({ status: res.statusCode, texto }))
    })
    req.setTimeout(8000, () => req.destroy(new Error('sem resposta')))
    req.on('error', falha)
    req.end()
  })
}

/** Servidor falso cujo comportamento pode ser trocado durante o teste. */
async function falso(t, inicial) {
  const acessos = []
  let atual = inicial
  const srv = http.createServer((req, res) => { acessos.push(req.url); atual(req, res) })
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
  t.after(() => { srv.closeAllConnections(); srv.close() })
  return { url: `http://127.0.0.1:${srv.address().port}`, acessos, definir: (fn) => { atual = fn } }
}

async function subir(t) {
  assert.ok(fs.existsSync(INDEX), 'server/index.mjs ainda não existe')
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'idx-'))
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }))
  const workspace = path.join(raiz, 'ws')
  const falsos = path.join(raiz, 'bin')
  fs.mkdirSync(path.join(workspace, 'logs'), { recursive: true })
  fs.mkdirSync(falsos)
  fs.writeFileSync(path.join(workspace, '.env'), `${CANARIO}\n`)
  fs.writeFileSync(path.join(workspace, 'logs/boot.log'), `2026-12-01T10:00:00Z MARCADOR-DE-LOG senha=${CANARIO}\n`)
  fs.writeFileSync(path.join(workspace, 'logs/notify.log'), `${CANARIO}\n`)
  // openclaw falso: só a lista de agentes funciona; qualquer outra chamada falha escrevendo um segredo em stderr
  fs.writeFileSync(path.join(falsos, 'openclaw'), `#!/bin/bash
if [ "$*" = "agents list --json" ]; then echo '[{"id":"a","name":"A","model":"m","agentDir":"${CANARIO}"}]'; exit 0; fi
echo "erro: token=${SEGREDO} ${CANARIO}" >&2; exit 1
`, { mode: 0o755 })
  const ollama = await falso(t, (q, r) => r.end('{"models":[]}'))
  const estranho = await falso(t, (q, r) => r.end('{"models":[{"name":"alcancado"}]}'))
  const filho = spawn(process.execPath, [INDEX], {
    env: { PATH: falsos, HOME: raiz, API_PORT: '0', API_WORKSPACE: workspace, OLLAMA_BASE_URL: ollama.url },
    stdio: ['ignore', 'pipe', 'pipe'] })
  t.after(() => filho.kill('SIGKILL'))
  const saidas = { stdout: '', stderr: '' }
  filho.stderr.on('data', (c) => { saidas.stderr += c })
  const porta = await new Promise((ok, falha) => {
    const prazo = setTimeout(() => falha(new Error(`não anunciou a porta: ${saidas.stdout} ${saidas.stderr}`)), 8000)
    filho.stdout.on('data', (c) => {
      saidas.stdout += c
      const m = saidas.stdout.match(/listening 127\.0\.0\.1:(\d+)/)
      if (m) { clearTimeout(prazo); ok(Number(m[1])) }
    })
    filho.on('exit', (code) => { clearTimeout(prazo); falha(new Error(`saiu com ${code}: ${saidas.stderr}`)) })
  })
  return { porta, host: `127.0.0.1:${porta}`, ollama, estranho, filho, saidas }
}

test('escuta só em 127.0.0.1 e aceita apenas os hosts do contrato', async (t) => {
  if (!temComando('ss')) return t.skip('precisa do comando ss (pacote iproute2)')
  const { porta, filho } = await subir(t)
  const escutas = execFileSync('ss', ['-Hltnp'], { encoding: 'utf8' })
    .split('\n').filter((l) => l.includes(`pid=${filho.pid},`)).map((l) => l.trim().split(/\s+/)[3])
  assert.deepEqual(escutas, [`127.0.0.1:${porta}`])
  for (const host of [`127.0.0.1:${porta}`, `localhost:${porta}`, '127.0.0.1:5173', 'localhost:5173']) {
    assert.equal((await pedir(porta, '/api/health', host)).status, 200, host)
  }
  for (const host of ['site-malicioso.example', 'localhost', '127.0.0.1:8080', '']) {
    assert.equal((await pedir(porta, '/api/health', host)).status, 403, host)
  }
})

test('usa OLLAMA_BASE_URL e nunca segue um redirecionamento', async (t) => {
  const { porta, host, ollama, estranho } = await subir(t)
  ollama.definir((q, r) => { r.writeHead(302, { Location: `${estranho.url}/api/ps` }); r.end() })
  assert.equal((await pedir(porta, '/api/ollama', host)).status, 502)
  assert.deepEqual(estranho.acessos, [], 'o redirecionamento foi seguido')
  ollama.definir((q, r) => r.end(JSON.stringify({ models: [{ name: 'qwen', size_vram: 5, context_length: 8192, expires_at: null }] })))
  const res = await pedir(porta, '/api/ollama', host)
  assert.equal(res.status, 200)
  assert.deepEqual(JSON.parse(res.texto).data, { models: [{ name: 'qwen', sizeVramBytes: 5, contextLength: 8192, expiresAt: null }] })
  assert.ok(ollama.acessos.every((a) => a === '/api/ps'))
})

test('usa API_WORKSPACE e só lê o log permitido, com o segredo mascarado', async (t) => {
  const { porta, host } = await subir(t)
  const res = await pedir(porta, '/api/logs?limit=50', host)
  assert.equal(res.status, 200)
  assert.ok(res.texto.includes('MARCADOR-DE-LOG'))
  assert.ok(!res.texto.includes(CANARIO), 'vazou conteúdo de log ou arquivo proibido')
})

test('chama o openclaw só com o ambiente mínimo e não repassa campos internos', async (t) => {
  const { porta, host } = await subir(t)
  const res = await pedir(porta, '/api/agents', host)
  assert.equal(res.status, 200)
  const agentes = JSON.parse(res.texto).data
  assert.deepEqual(agentes, [{ id: 'a', name: 'A', model: 'm', state: 'unknown', lastActivityAt: null }])
  assert.ok(!res.texto.includes(CANARIO))
})

test('falha de fonte: 502 genérico e NADA escrito em stdout nem stderr além da linha de início', async (t) => {
  const { porta, host, saidas } = await subir(t)
  const res = await pedir(porta, '/api/usage', host)
  assert.equal(res.status, 502)
  assert.deepEqual(JSON.parse(res.texto), { error: 'source_unavailable' })
  assert.ok(!res.texto.includes('sk-') && !res.texto.includes(CANARIO))
  await new Promise((ok) => setTimeout(ok, 300))
  assert.equal(saidas.stderr, '')
  assert.match(saidas.stdout, /^listening 127\.0\.0\.1:\d+\n?$/)
})
