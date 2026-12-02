// Comandos e rede reais, só contra programas e servidores FALSOS criados pelo teste.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRealIo } from '../../server/io.mjs'

const CANARIO = 'CANARIO-NAO-PODE-APARECER'
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
const BASICOS = ':/usr/bin:/bin' // os falsos usam touch, env, sleep, head, tr

function pastaDeFalsos(t) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'falsos-io-'))
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }))
  const criar = (nome, corpo) => {
    const alvo = path.join(pasta, nome)
    fs.writeFileSync(alvo, `#!/bin/bash\n${corpo}\n`)
    fs.chmodSync(alvo, 0o755)
  }
  return { pasta, criar }
}

async function servidor(t, tratador) {
  const acessos = []
  const srv = http.createServer((req, res) => { acessos.push(req.url); tratador(req, res) })
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
  t.after(() => { srv.closeAllConnections(); srv.close() })
  return { url: `http://127.0.0.1:${srv.address().port}`, acessos }
}

const AGENTES = ['openclaw', ['agents', 'list', '--json']]

test('run só executa as três chamadas exatas da lista', async (t) => {
  const { pasta, criar } = pastaDeFalsos(t)
  const marca = path.join(pasta, 'executou')
  criar('openclaw', `touch "${marca}"; echo '[]'`)
  criar('cat', `touch "${marca}"`)
  const { run } = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', env: { PATH: pasta + BASICOS } })
  for (const [cmd, args] of [['cat', ['/etc/passwd']], ['sh', ['-c', 'touch x']], ['bash', ['-c', 'echo x']],
    ['openclaw', ['gateway', 'stop']], ['openclaw', ['agents', 'list']], ['openclaw', ['agents', 'list', '--json', ';touch x']],
    ['openclaw', ['sessions', '--json']], ['ps', ['aux']], ['ps', ['-eo', 'pid=,args=', '-x']], ['/bin/ps', ['-eo', 'pid=,args=']],
    ['openclaw', []], ['', []]]) {
    await assert.rejects(() => run(cmd, args, {}), undefined, `${cmd} ${args.join(' ')}`)
  }
  assert.equal(fs.existsSync(marca), false, 'algum programa foi executado indevidamente')
  assert.deepEqual(JSON.parse((await run(...AGENTES, {})).stdout), [])
  assert.equal(fs.existsSync(marca), true)
})

test('run: sem shell e com ambiente mínimo (só PATH, HOME, LANG, LC_ALL e OPENCLAW_*)', async (t) => {
  const { pasta, criar } = pastaDeFalsos(t)
  criar('openclaw', 'env')
  const env = { PATH: pasta + BASICOS, HOME: '/tmp/casa-falsa', LANG: 'C', LC_ALL: 'C', OPENCLAW_STATE_DIR: '/tmp/estado',
    CANARIO_SEGREDO: CANARIO, OPENROUTER_API_KEY: CANARIO, SHELL: '/bin/zsh', NODE_OPTIONS: '--x' }
  const { run } = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', env })
  const { stdout } = await run(...AGENTES, {})
  const chaves = stdout.split('\n').filter(Boolean).map((l) => l.split('=')[0]).filter((k) => k !== '_' && k !== 'PWD' && k !== 'SHLVL')
  assert.deepEqual(chaves.sort(), ['HOME', 'LANG', 'LC_ALL', 'OPENCLAW_STATE_DIR', 'PATH'])
  assert.ok(!stdout.includes(CANARIO))
})

test('run: tempo limite mata o processo e o limite de saída é respeitado', async (t) => {
  const { pasta, criar } = pastaDeFalsos(t)
  const pidfile = path.join(pasta, 'pid')
  criar('openclaw', `echo $$ > "${pidfile}"; sleep 30`)
  const { run } = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', env: { PATH: pasta + BASICOS }, runTimeoutMs: 300 })
  const inicio = Date.now()
  await assert.rejects(() => run(...AGENTES, {}))
  assert.ok(Date.now() - inicio < 5000)
  await dormir(300)
  const pid = Number(fs.readFileSync(pidfile, 'utf8'))
  assert.throws(() => process.kill(pid, 0), undefined, 'o processo filho continuou vivo')
  criar('openclaw', 'head -c 50000 /dev/zero | tr "\\0" "a"')
  const pequeno = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', env: { PATH: pasta + BASICOS }, runMaxBuffer: 1000 })
  await assert.rejects(() => pequeno.run(...AGENTES, {}))
})

test('run: o sinal de cancelamento encerra o processo', async (t) => {
  const { pasta, criar } = pastaDeFalsos(t)
  const pidfile = path.join(pasta, 'pid')
  criar('openclaw', `echo $$ > "${pidfile}"; sleep 30`)
  const { run } = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', env: { PATH: pasta + BASICOS }, runTimeoutMs: 20000 })
  const controle = new AbortController()
  const promessa = run(...AGENTES, { signal: controle.signal })
  await dormir(300)
  const antes = Date.now()
  controle.abort()
  await assert.rejects(() => promessa)
  assert.ok(Date.now() - antes < 3000, 'o cancelamento não foi repassado ao processo')
  await dormir(300)
  assert.throws(() => process.kill(Number(fs.readFileSync(pidfile, 'utf8')), 0))
})

test('fetchJson: lê JSON, não segue redirecionamento e limita tempo e tamanho', async (t) => {
  const segundo = await servidor(t, (q, r) => { r.end('{"alcancado":true}') })
  const alvo = await servidor(t, (req, res) => {
    if (req.url === '/ok') return res.end('{"a":1}')
    if (req.url === '/redir') { res.writeHead(302, { Location: `${segundo.url}/x` }); return res.end() }
    if (req.url === '/lento') return setTimeout(() => res.end('{}'), 3000)
    if (req.url === '/grande') return res.end(`{"x":"${'a'.repeat(3_000_000)}"}`)
    if (req.url === '/texto') return res.end('isto nao e json')
    res.writeHead(404); res.end('{}')
  })
  const { fetchJson } = createRealIo({ ollamaUrl: alvo.url, fetchTimeoutMs: 400, fetchMaxBytes: 1_000_000 })
  assert.deepEqual(await fetchJson(`${alvo.url}/ok`, {}), { a: 1 })
  await assert.rejects(() => fetchJson(`${alvo.url}/redir`, {}))
  assert.deepEqual(segundo.acessos, [], 'o redirecionamento foi seguido')
  await assert.rejects(() => fetchJson(`${alvo.url}/grande`, {}))
  await assert.rejects(() => fetchJson(`${alvo.url}/texto`, {}))
  await assert.rejects(() => fetchJson(`${alvo.url}/nao-existe`, {}))
  const inicio = Date.now()
  await assert.rejects(() => fetchJson(`${alvo.url}/lento`, {}))
  assert.ok(Date.now() - inicio < 2500)
})

test('fetchJson e probe só falam com a origem do Ollama (e o gateway local)', async (t) => {
  const permitido = await servidor(t, (q, r) => r.end('{"ok":true}'))
  const estranho = await servidor(t, (q, r) => r.end('{"ok":true}'))
  const { fetchJson, probe } = createRealIo({ ollamaUrl: permitido.url })
  await assert.rejects(() => fetchJson(`${estranho.url}/api/ps`, {}))
  assert.equal(await probe(`${estranho.url}/api/tags`, {}), false)
  assert.deepEqual(estranho.acessos, [], 'acessou uma origem não permitida')
  for (const url of ['http://localhost:1/x', 'https://example.com/', 'file:///etc/passwd', 'ftp://127.0.0.1/', 'nao-e-url', '']) {
    await assert.rejects(() => fetchJson(url, {}), undefined, url)
    assert.equal(await probe(url, {}), false, url)
  }
  assert.equal(await probe(`${permitido.url}/api/tags`, {}), true)
  assert.deepEqual(permitido.acessos, ['/api/tags'])
})

test('probe: só 2xx é verdadeiro; redirecionamento, erro e lentidão são falsos e nunca lançam', async (t) => {
  const segundo = await servidor(t, (q, r) => r.end('ok'))
  const alvo = await servidor(t, (req, res) => {
    if (req.url === '/dois') return res.end('ok')
    if (req.url === '/redir') { res.writeHead(302, { Location: `${segundo.url}/x` }); return res.end() }
    if (req.url === '/lento') return setTimeout(() => res.end('ok'), 3000)
    res.writeHead(500); res.end('erro')
  })
  const { probe } = createRealIo({ ollamaUrl: alvo.url, fetchTimeoutMs: 400 })
  assert.equal(await probe(`${alvo.url}/dois`, {}), true)
  assert.equal(await probe(`${alvo.url}/redir`, {}), false)
  assert.deepEqual(segundo.acessos, [])
  assert.equal(await probe(`${alvo.url}/erro`, {}), false)
  const inicio = Date.now()
  assert.equal(await probe(`${alvo.url}/lento`, {}), false)
  assert.ok(Date.now() - inicio < 2500)
  const { probe: fora } = createRealIo({ ollamaUrl: 'http://127.0.0.1:1' })
  assert.equal(await fora('http://127.0.0.1:1/api/tags', {}), false, 'porta fechada')
})

test('o gateway local (127.0.0.1:18789) é uma origem permitida', async (t) => {
  const srv = http.createServer((q, r) => r.end('ok'))
  const livre = await new Promise((ok) => { srv.once('error', () => ok(false)); srv.listen(18789, '127.0.0.1', () => ok(true)) })
  if (!livre) return t.skip('porta 18789 ocupada (o gateway real está no ar); não toco nele')
  t.after(() => { srv.closeAllConnections(); srv.close() })
  const { probe } = createRealIo({ ollamaUrl: 'http://127.0.0.1:11434', fetchTimeoutMs: 1000 })
  assert.equal(await probe('http://127.0.0.1:18789/', {}), true)
  assert.equal(await probe('http://127.0.0.1:18790/', {}), false)
})
