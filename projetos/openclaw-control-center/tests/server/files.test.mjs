// Único módulo que lê arquivos. Workspace temporário com "canários" em tudo o que é proibido.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createFiles } from '../../server/files.mjs'

const CANARIO = 'CANARIO-NAO-PODE-APARECER'
const temMkfifo = (() => { try { execFileSync('which', ['mkfifo'], { stdio: 'ignore' }); return true } catch { return false } })()
const LOGS = ['boot.log', 'sentinel.log', 'vault_watcher.log', 'vault_log.log']

function montar(t) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-files-'))
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }))
  const gravar = (rel, texto) => {
    const destino = path.join(raiz, rel)
    fs.mkdirSync(path.dirname(destino), { recursive: true })
    fs.writeFileSync(destino, texto)
    return destino
  }
  for (const rel of ['.env', 'openclaw.json', 'config/local.env', 'credentials/c.json', 'state/s.json',
    'vault-real/99-Cofre-Privado/Credenciais.md', 'logs/notify.log', 'logs/openclaw-gateway.log']) {
    gravar(rel, `${CANARIO}\n`)
  }
  fs.symlinkSync(path.join(raiz, 'vault-real'), path.join(raiz, 'vault')) // como no ambiente real
  return { raiz, gravar }
}

const lerTudo = async (arquivos) => JSON.stringify({
  logs: await Promise.all(LOGS.map((n) => arquivos.logTail(n, 1024))),
  specs: await arquivos.projectSpecs(),
})

test('logTail devolve o fim do arquivo e informa o corte', async (t) => {
  const { raiz, gravar } = montar(t)
  gravar('logs/boot.log', 'pequeno\n')
  gravar('logs/sentinel.log', 'a'.repeat(100) + '\nfim\n')
  const arquivos = createFiles({ workspace: raiz })
  assert.deepEqual(await arquivos.logTail('boot.log', 1024), { text: 'pequeno\n', truncated: false })
  const corte = await arquivos.logTail('sentinel.log', 10)
  assert.equal(corte.truncated, true)
  assert.ok(corte.text.endsWith('\nfim\n') && corte.text.length === 10, JSON.stringify(corte))
  assert.equal(await arquivos.logTail('vault_log.log', 1024), null, 'arquivo ausente')
})

test('logTail só aceita os 4 nomes permitidos; o resto lança sem ler nada', async (t) => {
  const { raiz } = montar(t)
  const arquivos = createFiles({ workspace: raiz })
  for (const nome of ['notify.log', 'openclaw-gateway.log', '../.env', '../openclaw.json', 'boot.log/../../.env',
    '/etc/passwd', 'BOOT.LOG', 'boot.log ', '', undefined, '.env', 'config/local.env']) {
    await assert.rejects(async () => arquivos.logTail(nome, 1024), undefined, String(nome))
  }
})

test('atalho, hardlink, pasta e FIFO viram null (e FIFO não trava)', async (t) => {
  if (!temMkfifo) return t.skip('precisa do comando mkfifo (coreutils)')
  const { raiz, gravar } = montar(t)
  const arquivos = createFiles({ workspace: raiz })
  fs.symlinkSync(path.join(raiz, '.env'), path.join(raiz, 'logs/boot.log'))
  fs.linkSync(gravar('config/hard.txt', `${CANARIO}\n`), path.join(raiz, 'logs/sentinel.log'))
  fs.mkdirSync(path.join(raiz, 'logs/vault_watcher.log'))
  execFileSync('mkfifo', [path.join(raiz, 'logs/vault_log.log')])
  const inicio = Date.now()
  for (const nome of LOGS) assert.equal(await arquivos.logTail(nome, 1024), null, nome)
  assert.ok(Date.now() - inicio < 3000, 'travou num arquivo especial')
})

test('pasta logs que é atalho: tudo é null', async (t) => {
  const { raiz, gravar } = montar(t)
  fs.rmSync(path.join(raiz, 'logs'), { recursive: true })
  gravar('config/boot.log', `${CANARIO}\n`)
  fs.symlinkSync(path.join(raiz, 'config'), path.join(raiz, 'logs'))
  const arquivos = createFiles({ workspace: raiz })
  for (const nome of LOGS) assert.equal(await arquivos.logTail(nome, 1024), null, nome)
})

test('arquivo gigante: lê só o fim, sem carregar o arquivo inteiro', async (t) => {
  const { raiz } = montar(t)
  const destino = path.join(raiz, 'logs/boot.log')
  fs.writeFileSync(destino, 'INICIO\n')
  fs.truncateSync(destino, 2 ** 31 + 10) // esparso: 2 GiB sem ocupar disco
  fs.appendFileSync(destino, '\nULTIMA-LINHA\n')
  const memoria = process.memoryUsage().rss
  const { text, truncated } = await createFiles({ workspace: raiz }).logTail('boot.log', 262144)
  assert.ok(text.endsWith('ULTIMA-LINHA\n'))
  assert.equal(truncated, true)
  assert.ok(text.length <= 262144)
  assert.ok(process.memoryUsage().rss - memoria < 200 * 1024 * 1024)
})

test('projectSpecs: pastas reais com 01-SPEC.md comum, ordenadas, com head limitado', async (t) => {
  const { raiz, gravar } = montar(t)
  const P = 'vault-real/02-Projetos-Ativos'
  gravar(`${P}/zeta/01-SPEC.md`, '---\nstatus: aprovado\n---\n' + 'x'.repeat(20000))
  gravar(`${P}/mega cozinha/01-SPEC.md`, '---\nstatus: pending_approval\n---\n')
  gravar(`${P}/sem-spec/00-Indice.md`, 'x')
  gravar(`${P}/.oculta/01-SPEC.md`, `${CANARIO}\n`)
  const lista = await createFiles({ workspace: raiz }).projectSpecs()
  assert.deepEqual(lista.map((p) => p.slug), ['mega cozinha', 'zeta'])
  assert.ok(lista[1].head.startsWith('---\nstatus: aprovado\n---\n'))
  assert.equal(lista[1].head.length, 8192)
})

test('projectSpecs: atalhos, hardlinks e arquivos especiais são ignorados', async (t) => {
  if (!temMkfifo) return t.skip('precisa do comando mkfifo (coreutils)')
  const { raiz, gravar } = montar(t)
  const P = path.join(raiz, 'vault-real/02-Projetos-Ativos')
  gravar('vault-real/02-Projetos-Ativos/bom/01-SPEC.md', '---\nstatus: aprovado\n---\n')
  fs.symlinkSync(path.join(raiz, 'vault-real/99-Cofre-Privado'), path.join(P, 'pasta-atalho'))
  fs.mkdirSync(path.join(P, 'spec-atalho'))
  fs.symlinkSync(path.join(raiz, '.env'), path.join(P, 'spec-atalho/01-SPEC.md'))
  fs.mkdirSync(path.join(P, 'spec-hard'))
  fs.linkSync(path.join(raiz, 'config/local.env'), path.join(P, 'spec-hard/01-SPEC.md'))
  fs.mkdirSync(path.join(P, 'spec-fifo'))
  execFileSync('mkfifo', [path.join(P, 'spec-fifo/01-SPEC.md')])
  const inicio = Date.now()
  const lista = await createFiles({ workspace: raiz }).projectSpecs()
  assert.deepEqual(lista.map((p) => p.slug), ['bom'])
  assert.ok(!JSON.stringify(lista).includes(CANARIO))
  assert.ok(Date.now() - inicio < 3000)
})

test('projectSpecs: 02-Projetos-Ativos ausente ou atalho → lista vazia', async (t) => {
  const { raiz } = montar(t)
  assert.deepEqual(await createFiles({ workspace: raiz }).projectSpecs(), [], 'ausente')
  fs.symlinkSync(path.join(raiz, 'vault-real/99-Cofre-Privado'), path.join(raiz, 'vault-real/02-Projetos-Ativos'))
  fs.mkdirSync(path.join(raiz, 'vault-real/99-Cofre-Privado/segredo'))
  fs.writeFileSync(path.join(raiz, 'vault-real/99-Cofre-Privado/segredo/01-SPEC.md'), `---\ntitle: ${CANARIO}\n---\n`)
  assert.deepEqual(await createFiles({ workspace: raiz }).projectSpecs(), [], 'atalho para o cofre')
})

test('no máximo 500 projetos', async (t) => {
  const { raiz, gravar } = montar(t)
  for (let i = 0; i < 520; i++) gravar(`vault-real/02-Projetos-Ativos/p${String(i).padStart(3, '0')}/01-SPEC.md`, '---\n---\n')
  assert.equal((await createFiles({ workspace: raiz }).projectSpecs()).length, 500)
})

test('nada proibido aparece em nenhuma saída', async (t) => {
  const { raiz, gravar } = montar(t)
  gravar('logs/boot.log', 'linha de boot\n')
  gravar('vault-real/02-Projetos-Ativos/p/01-SPEC.md', '---\nstatus: aprovado\n---\n')
  const saida = await lerTudo(createFiles({ workspace: raiz }))
  assert.ok(!saida.includes(CANARIO))
  assert.ok(saida.includes('linha de boot') && saida.includes('"slug":"p"'))
})
