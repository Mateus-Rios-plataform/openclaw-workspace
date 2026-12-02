// Lógica das fontes, com arquivos, comandos e rede FALSOS (injetados). Dados fictícios.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import { createRealSources } from '../../server/sources.mjs'

const AGORA = Date.parse('2026-12-01T15:00:00.000Z')
const OLLAMA = 'http://127.0.0.1:11434'
const CANARIO = 'CANARIO-NAO-PODE-APARECER'
const CORPO = 'Zq7Xv9Kp2Lm4Nt6Rw8Ys1Bd3Fg5Hj0Ac'
const LOGS = ['boot.log', 'sentinel.log', 'vault_watcher.log', 'vault_log.log']
const PS = ['ps', '-eo', 'pid=,args=']
const AGENTES = ['openclaw', 'agents', 'list', '--json']
const SESSOES = ['openclaw', 'sessions', '--all-agents', '--json']

function criar({ comandos = {}, json = {}, vivos = [], logs = {}, specs = [], ollamaUrl = OLLAMA } = {}) {
  const chamadas = { run: [], fetchJson: [], probe: [], logTail: [], projectSpecs: 0 }
  const sources = createRealSources({
    workspace: os.tmpdir(),
    ollamaUrl,
    now: () => AGORA,
    files: {
      logTail: async (nome, max) => {
        chamadas.logTail.push([nome, max])
        return logs[nome] ?? null
      },
      projectSpecs: async () => { chamadas.projectSpecs++; return specs },
    },
    run: async (cmd, args) => {
      chamadas.run.push([cmd, ...args])
      const chave = [cmd, ...args].join(' ')
      if (!(chave in comandos)) throw new Error(`comando falhou: ${CANARIO}`)
      const saida = comandos[chave]
      return { stdout: typeof saida === 'string' ? saida : JSON.stringify(saida) }
    },
    fetchJson: async (url) => {
      chamadas.fetchJson.push(url)
      if (!(url in json)) throw new Error('sem rede')
      return json[url]
    },
    probe: async (url) => { chamadas.probe.push(url); return vivos.includes(url) },
  })
  return { sources, chamadas }
}
const chave = (a) => a.join(' ')
const semCanario = (valor) => assert.ok(!JSON.stringify(valor).includes(CANARIO), JSON.stringify(valor))

test('ollamaUrl: só http com localhost ou IP literal de loopback/RFC 1918, sem extras', () => {
  for (const url of ['http://8.8.8.8:11434', 'https://ollama.exemplo.com', 'http://100.100.1.1:1', 'nao-e-url',
    'http://10.0.0.1.exemplo.com:11434', 'http://127.0.0.1.nip.io:11434', 'http://192.168.0.1@8.8.8.8:11434',
    'http://usuario:senha@127.0.0.1:11434', 'http://172.32.0.1:11434', 'http://100.64.0.1:11434',
    'http://169.254.169.254', 'http://0.0.0.0:11434', 'ftp://127.0.0.1/', 'https://127.0.0.1:11434',
    'http://localhost.exemplo.com:1', 'http://127.0.0.1:11434/api/tags', 'http://127.0.0.1:11434/?x=1',
    'http://127.0.0.1:11434/#x', 'http://[fe80::1]:11434', 'http://[::1]x:1']) {
    assert.throws(() => criar({ ollamaUrl: url }), undefined, url)
  }
  for (const url of ['http://localhost:11434', 'http://127.0.0.1:11434', 'http://192.168.0.2:11434',
    'http://10.20.30.40:11434', 'http://172.16.0.9:11434', 'http://172.31.255.254:11434']) {
    assert.doesNotThrow(() => criar({ ollamaUrl: url }), url)
  }
})

test('serviços: estados vêm das checagens e o detalhe não vaza linha de comando', async () => {
  const ps = `  10 /usr/bin/python3 /x/scripts/vault_watcher.py\n  11 bash /x/scripts/sentinel.sh run 30 --token=${CANARIO}\n`
  const { sources, chamadas } = criar({ comandos: { [chave(PS)]: ps }, vivos: [`${OLLAMA}/api/tags`] })
  const lista = await sources.services()
  assert.deepEqual(Object.fromEntries(lista.map((s) => [s.id, s.state])), {
    ollama: 'online', gateway: 'offline', 'vault-watcher': 'online', sentinel: 'online', tunnel: 'idle' })
  for (const s of lista) assert.deepEqual(Object.keys(s).sort(), ['detail', 'id', 'name', 'state'])
  semCanario(lista)
  assert.ok(!JSON.stringify(lista).includes('11434') && !JSON.stringify(lista).includes('/x/scripts'))
  assert.deepEqual([...chamadas.probe].sort(), [`${OLLAMA}/api/tags`, 'http://127.0.0.1:18789/'].sort())
  assert.deepEqual(chamadas.run, [PS])
})

test('serviços: texto solto de outros comandos não conta como processo', async () => {
  const ps = [
    '  20 tail -f /x/logs/vault_watcher.log', '  21 bash /x/scripts/sentinel.sh status',
    '  22 /home/<USUARIO>/.local/bin/cloudflared --version', '  23 grep sentinel.sh run', '  24 vim /x/scripts/vault_watcher.py',
    '  25 /bin/cloudflared update'].join('\n')
  const { sources } = criar({ comandos: { [chave(PS)]: ps } })
  assert.deepEqual(Object.fromEntries((await sources.services()).map((s) => [s.id, s.state])), {
    ollama: 'offline', gateway: 'offline', 'vault-watcher': 'offline', sentinel: 'offline', tunnel: 'idle' })
})

test('serviços: túnel ativo e gateway no ar', async () => {
  const { sources } = criar({ comandos: { [chave(PS)]: '  9 /bin/cloudflared tunnel --url http://127.0.0.1:1\n' },
    vivos: ['http://127.0.0.1:18789/'] })
  assert.deepEqual(Object.fromEntries((await sources.services()).map((s) => [s.id, s.state])), {
    ollama: 'offline', gateway: 'online', 'vault-watcher': 'offline', sentinel: 'offline', tunnel: 'online' })
})

test('serviços: se o ps falhar, só os processos ficam desconhecidos', async () => {
  const { sources } = criar({ vivos: [`${OLLAMA}/api/tags`] })
  assert.deepEqual(Object.fromEntries((await sources.services()).map((s) => [s.id, s.state])), {
    ollama: 'online', gateway: 'offline', 'vault-watcher': 'unknown', sentinel: 'unknown', tunnel: 'unknown' })
})

test('ollama: converte os campos, usa null quando falta e falha vira erro', async () => {
  const url = `${OLLAMA}/api/ps`
  const ok = criar({ json: { [url]: { models: [
    { name: 'qwen-32k', size_vram: 5000, context_length: 8192, expires_at: '2026-12-01T15:05:00Z', digest: CANARIO },
    { name: 'outro' }] } } })
  assert.deepEqual(await ok.sources.ollama(), { models: [
    { name: 'qwen-32k', sizeVramBytes: 5000, contextLength: 8192, expiresAt: '2026-12-01T15:05:00Z' },
    { name: 'outro', sizeVramBytes: null, contextLength: null, expiresAt: null }] })
  await assert.rejects(() => criar().sources.ollama())
  await assert.rejects(() => criar({ json: { [url]: { models: 'nao-e-lista' } } }).sources.ollama())
  await assert.rejects(() => criar({ json: { [url]: [] } }).sources.ollama())
})

test('agentes: estado deduzido da sessão mais recente, sem campos extras', async () => {
  const ids = ['rodando', 'velho', 'pronto', 'falhou', 'estourou', 'morto', 'vazio', 'estranho', 'semsessao', 'limite', 'passou']
  const agentes = ids.map((id) => ({ id, name: id.toUpperCase(), model: `m/${id}`, agentDir: CANARIO, workspace: CANARIO, bindings: CANARIO }))
  const s = (agentId, status, haSegundos) => ({ agentId, status, updatedAt: AGORA - haSegundos * 1000, key: CANARIO, participants: [CANARIO] })
  const sessions = [s('rodando', 'failed', 900), s('rodando', 'running', 30), s('velho', 'running', 600),
    s('pronto', 'done', 5), s('pronto', 'failed', 50), s('falhou', 'failed', 5), s('estourou', 'timeout', 5),
    s('morto', 'killed', 5), s('vazio', null, 5), s('estranho', 'qualquer', 5), s('limite', 'running', 120), s('passou', 'running', 121)]
  const { sources } = criar({ comandos: { [chave(AGENTES)]: agentes, [chave(SESSOES)]: { sessions } } })
  const lista = await sources.agents()
  assert.deepEqual(lista.map((a) => a.id), ids)
  assert.deepEqual(lista.map((a) => a.state),
    ['working', 'unknown', 'idle', 'error', 'error', 'error', 'unknown', 'unknown', 'unknown', 'working', 'unknown'])
  assert.equal(lista[0].lastActivityAt, new Date(AGORA - 30000).toISOString())
  assert.equal(lista[8].lastActivityAt, null)
  for (const a of lista) assert.deepEqual(Object.keys(a).sort(), ['id', 'lastActivityAt', 'model', 'name', 'state'])
  semCanario(lista)
})

test('agentes: sem sessões tudo é desconhecido; lista inválida ou ausente é erro', async () => {
  const lista = [{ id: 'a', name: 'A', model: 'm' }]
  const esperado = [{ id: 'a', name: 'A', model: 'm', state: 'unknown', lastActivityAt: null }]
  assert.deepEqual(await criar({ comandos: { [chave(AGENTES)]: lista } }).sources.agents(), esperado)
  assert.deepEqual(await criar({ comandos: { [chave(AGENTES)]: lista, [chave(SESSOES)]: { sessions: 'x' } } }).sources.agents(), esperado)
  await assert.rejects(() => criar().sources.agents())
  await assert.rejects(() => criar({ comandos: { [chave(AGENTES)]: { agents: lista } } }).sources.agents())
})

test('uso: agrupa por agente e modelo, soma só o que existe e informa a cobertura', async () => {
  const sessions = [
    { agentId: 'a', model: 'm1', inputTokens: 100, outputTokens: 10 },
    { agentId: 'a', model: 'm1', inputTokens: 50, outputTokens: null },
    { agentId: 'a', model: 'm1' },
    { agentId: 'a', model: 'm2', inputTokens: 7, outputTokens: 3 },
    { agentId: 'b', model: 'm2', inputTokens: null, outputTokens: null, key: CANARIO },
    { agentId: 'c', model: 'm3', inputTokens: 0, outputTokens: 0 }]
  const { sources } = criar({ comandos: { [chave(SESSOES)]: { sessions } } })
  const uso = await sources.usage()
  const por = Object.fromEntries(uso.items.map((i) => [`${i.agent}/${i.model}`, i]))
  assert.deepEqual(Object.keys(por).sort(), ['a/m1', 'a/m2', 'b/m2', 'c/m3'])
  assert.deepEqual(por['a/m1'], { agent: 'a', model: 'm1', inputTokens: 150, outputTokens: 10, sessionsWithTokens: 2, sessionsTotal: 3 })
  assert.deepEqual(por['a/m2'], { agent: 'a', model: 'm2', inputTokens: 7, outputTokens: 3, sessionsWithTokens: 1, sessionsTotal: 1 })
  assert.deepEqual([por['b/m2'].inputTokens, por['b/m2'].outputTokens, por['b/m2'].sessionsWithTokens], [null, null, 0])
  assert.deepEqual([por['c/m3'].inputTokens, por['c/m3'].outputTokens, por['c/m3'].sessionsWithTokens], [0, 0, 1])
  assert.deepEqual(uso.coverage, { sessionsWithTokens: 4, sessionsTotal: 6 })
  semCanario(uso)
  await assert.rejects(() => criar().sources.usage())
  await assert.rejects(() => criar({ comandos: { [chave(SESSOES)]: { sessions: 'x' } } }).sources.usage())
})

test('saída de comando que não é JSON vira erro', async () => {
  const { sources } = criar({ comandos: { [chave(AGENTES)]: 'aviso solto', [chave(SESSOES)]: 'aviso solto' } })
  await assert.rejects(() => sources.agents())
  await assert.rejects(() => sources.usage())
})

test('projetos: só o cabeçalho do início conta', async () => {
  const spec = (slug, head) => ({ slug, head })
  const { sources, chamadas } = criar({ specs: [
    spec('aprovado', '---\ntitle: "Meu Painel"\nstatus: aprovado\nui_aprovada: true\n---\ncorpo\n'),
    spec('mega cozinha', '﻿---\r\nstatus: pending_approval\r\n---\r\n'),
    spec('no-corpo', '# x\n\n---\ntitle: falso\nstatus: aprovado\nui_aprovada: true\n---\n'),
    spec('sem-fim', '---\nstatus: aprovado\n'),
    spec('estranho', '---\nstatus: talvez\nui_aprovada: sim\n---\nstatus: aprovado\n'),
    spec('aspas', "---\ntitle: 'Com aspas'\nstatus: \"aprovado\" # ok\nui_aprovada: true # sim\n---\n"),
    spec('indentado', '---\n  status: aprovado\n  ui_aprovada: true\n---\n'),
    spec('so-corpo', 'sem cabecalho\nstatus: aprovado\n')] })
  const por = Object.fromEntries((await sources.projects()).map((p) => [p.slug, p]))
  assert.equal(chamadas.projectSpecs, 1)
  assert.deepEqual(por.aprovado, { slug: 'aprovado', title: 'Meu Painel', specStatus: 'aprovado', uiApproved: true })
  assert.deepEqual([por['mega cozinha'].specStatus, por['mega cozinha'].uiApproved], ['pending_approval', false])
  assert.deepEqual(por.aspas, { slug: 'aspas', title: 'Com aspas', specStatus: 'aprovado', uiApproved: true })
  for (const slug of ['no-corpo', 'sem-fim', 'indentado', 'so-corpo']) {
    assert.deepEqual(por[slug], { slug, title: null, specStatus: null, uiApproved: false }, slug)
  }
  assert.deepEqual([por.estranho.specStatus, por.estranho.uiApproved], [null, false])
})

test('logs: pede só os 4 arquivos permitidos, na ordem, com o limite de leitura', async () => {
  const { sources, chamadas } = criar()
  assert.deepEqual(await sources.logs(100), [])
  assert.deepEqual(chamadas.logTail, LOGS.map((n) => [n, 262144]))
  assert.deepEqual(chamadas.run, [])
})

test('logs: data, nível, ANSI, linhas vazias, ordem estável e limite', async () => {
  const { sources } = criar({ logs: {
    'boot.log': { truncated: false, text: '2026-12-01T10:00:00-03:00 boot iniciado\n\n\u001b[32m[2026-12-01T14:00:00Z] ERRO ao subir\u001b[0m\nlinha sem data\n2026-12-01T10:00:00 sem fuso\n' },
    'vault_log.log': { truncated: false, text: '2026-12-01 12:00:00+00:00 aviso: resumo indisponível\n' } } })
  const linhas = await sources.logs(100)
  assert.deepEqual(linhas.map((l) => [l.at, l.source, l.level]), [
    [null, 'boot', 'info'], [null, 'boot', 'info'],
    ['2026-12-01T12:00:00.000Z', 'vault_log', 'warn'],
    ['2026-12-01T13:00:00.000Z', 'boot', 'info'],
    ['2026-12-01T14:00:00.000Z', 'boot', 'error']])
  assert.ok(!linhas.some((l) => l.text.includes('\u001b')))
  assert.deepEqual((await sources.logs(2)).map((l) => l.level), ['info', 'error'])
})

test('logs: o ANSI sai ANTES de mascarar (segredo colorido ou partido por cor não vaza)', async () => {
  const { sources } = criar({ logs: {
    'boot.log': { truncated: false, text:
      `\u001b[1msk-or-v1-${CORPO}\u001b[0m\n` +
      `token sk-or-v1-${CORPO.slice(0, 14)}\u001b[0m${CORPO.slice(14)} fim\n` +
      `\u001b[31mpassword=${CORPO}\u001b[0m\n` } } })
  const saida = (await sources.logs(100)).map((l) => l.text).join('\n')
  for (let i = 0; i + 6 <= CORPO.length; i++) assert.ok(!saida.includes(CORPO.slice(i, i + 6)), `sobrou ${CORPO.slice(i, i + 6)} -> ${saida}`)
  assert.ok(!saida.includes('\u001b'))
})

test('logs: arquivo cortado perde a primeira linha (parcial); o completo não', async () => {
  const { sources } = criar({ logs: {
    'boot.log': { truncated: true, text: 'RESTO-DE-LINHA-PARCIAL\nlinha inteira\n' },
    'sentinel.log': { truncated: false, text: 'primeira linha\nsegunda\n' },
    'vault_watcher.log': { truncated: true, text: 'so-uma-linha-parcial-sem-quebra' } } })
  const textos = (await sources.logs(100)).map((l) => l.text)
  assert.deepEqual(textos, ['linha inteira', 'primeira linha', 'segunda'])
})

test('logs: o texto lido é mascarado INTEIRO antes de dividir em linhas', async () => {
  const inicio = '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----'
  const linhasChave = [CORPO, CORPO.split('').reverse().join('')]
  const { sources } = criar({ logs: { 'boot.log': { truncated: false,
    text: `antes\n${inicio}\n${linhasChave.join('\n')}\n-----END OPENSSH PRIVATE KEY-----\ndepois\n` } } })
  const saida = JSON.stringify(await sources.logs(100))
  for (const l of linhasChave) for (let i = 0; i + 6 <= l.length; i++) assert.ok(!saida.includes(l.slice(i, i + 6)), saida)
  assert.ok(saida.includes('antes') && saida.includes('depois'))
})

test('logs: fim de chave privada sem o começo (janela cortada) não deixa o corpo', async () => {
  const resto = [CORPO.split('').reverse().join(''), 'Qw3Er5Ty7Ui9Op1As3Df5Gh7Jk9Lz1Xc']
  const { sources } = criar({ logs: { 'boot.log': { truncated: true,
    text: `PARCIAL-DESCARTADA\n${resto.join('\n')}\n-----END OPENSSH PRIVATE KEY-----\nseguinte\n` } } })
  const saida = JSON.stringify(await sources.logs(100))
  for (const l of resto) for (let i = 0; i + 6 <= l.length; i++) assert.ok(!saida.includes(l.slice(i, i + 6)), saida)
  assert.ok(saida.includes('seguinte'))
})

test('logs: o corte em 500 caracteres acontece DEPOIS de mascarar', async () => {
  const url = 'https://u:' + 'SegredoNaUrl99XYZabcdefgh' + '@exemplo.com'
  const chave = 'sk-or-v1-' + CORPO
  const longa = 'x'.repeat(3000)
  const { sources } = criar({ logs: { 'boot.log': { truncated: false,
    text: `${'x'.repeat(470)} ${url}\n${'x'.repeat(480)} ${chave} fim\n${longa}\n` } } })
  const linhas = await sources.logs(100)
  assert.ok(linhas.every((l) => l.text.length <= 500))
  const saida = JSON.stringify(linhas)
  assert.ok(!saida.includes('SegredoNa') && !saida.includes('Segredo') && !saida.includes('Zq7Xv9'), saida)
})

test('nenhum método usa outra fonte além do que o contrato descreve', async () => {
  const { sources, chamadas } = criar({ comandos: { [chave(PS)]: '', [chave(AGENTES)]: [], [chave(SESSOES)]: { sessions: [] } },
    json: { [`${OLLAMA}/api/ps`]: { models: [] } } })
  const tudo = [await sources.services(), await sources.ollama(), await sources.agents(), await sources.usage(),
    await sources.projects(), await sources.logs(500)]
  semCanario(tudo)
  const permitidos = new Set([chave(PS), chave(AGENTES), chave(SESSOES)])
  for (const c of chamadas.run) assert.ok(permitidos.has(chave(c)), `comando fora da lista: ${chave(c)}`)
  assert.deepEqual(chamadas.fetchJson, [`${OLLAMA}/api/ps`])
  for (const url of chamadas.probe) assert.ok([`${OLLAMA}/api/tags`, 'http://127.0.0.1:18789/'].includes(url), url)
  for (const [nome] of chamadas.logTail) assert.ok(LOGS.includes(nome), nome)
})
