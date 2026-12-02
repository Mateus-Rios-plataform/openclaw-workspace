// Cada capacidade perigosa fica no seu módulo: confere o que cada arquivo importa e usa.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const PERMITIDOS = {
  'mask.mjs': [],
  'app.mjs': ['node:http', './mask.mjs'],
  'files.mjs': ['node:fs', 'node:path'],
  'io.mjs': ['node:child_process', 'node:http', 'node:url'],
  'sources.mjs': ['node:path', './mask.mjs', './files.mjs', './io.mjs'],
  'index.mjs': ['node:os', 'node:path', './app.mjs', './sources.mjs'],
}

const lerFonte = (nome) => {
  const caminho = fileURLToPath(new URL(`../../server/${nome}`, import.meta.url))
  assert.ok(fs.existsSync(caminho), `server/${nome} ainda não existe`)
  // tira comentários para não confundir a análise com texto explicativo
  return fs.readFileSync(caminho, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importados(codigo) {
  const achados = []
  const padrao = /(?:^|[\n;])\s*(?:import|export)\b[^'"`;]*?\bfrom\s*(['"])([^'"]+)\1|(?:^|[\n;])\s*import\s*(['"])([^'"]+)\3/g
  for (const m of codigo.matchAll(padrao)) achados.push(m[2] ?? m[4])
  return achados
}

for (const [nome, permitidos] of Object.entries(PERMITIDOS)) {
  test(`${nome} importa só o permitido e não usa recursos dinâmicos`, () => {
    const codigo = lerFonte(nome)
    const usados = importados(codigo)
    for (const origem of usados) assert.ok(permitidos.includes(origem), `${nome} importa "${origem}"`)
    for (const origem of permitidos) {
      // exige que os módulos de apoio sejam realmente usados (evita reimplementar a capacidade por dentro)
      if (origem.startsWith('./')) assert.ok(usados.includes(origem), `${nome} deveria usar ${origem}`)
    }
    for (const [proibido, descricao] of [[/\bimport\s*\(/, 'import()'], [/\brequire\s*\(/, 'require()'],
      [/\bcreateRequire\b/, 'createRequire'], [/\bprocess\.binding\b/, 'process.binding'], [/\beval\s*\(/, 'eval'],
      [/\bnew\s+Function\b/, 'new Function'], [/\bFunction\s*\(/, 'Function()'], [/\bprocess\.dlopen\b/, 'dlopen']]) {
      assert.ok(!proibido.test(codigo), `${nome} usa ${descricao}`)
    }
  })
}

test('só io.mjs fala com processos e rede; só files.mjs toca em arquivos', () => {
  for (const nome of Object.keys(PERMITIDOS)) {
    const codigo = lerFonte(nome)
    if (nome !== 'io.mjs') assert.ok(!/\bexecFile|\bspawn|\bfork\(|\bexecSync|\bhttp\.request|\bfetch\s*\(|\bnet\./.test(codigo), `${nome} fala com processos ou rede`)
    if (nome !== 'files.mjs') assert.ok(!/\breadFile|\breadSync|\bopenSync|\bcreateReadStream|\breaddir|\blstat|\bstatSync|\bfs\./.test(codigo), `${nome} toca em arquivos`)
  }
})
