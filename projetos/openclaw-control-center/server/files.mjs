// Único módulo que lê arquivos. Só os 4 logs permitidos e o início de 01-SPEC.md de cada projeto.
import fs from 'node:fs'
import path from 'node:path'

const LOG_NAMES = new Set(['boot.log', 'sentinel.log', 'vault_watcher.log', 'vault_log.log'])
const OPEN_FLAGS = fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK
const MAX_PROJECTS = 500
const HEAD_BYTES = 8192

async function isRealDirectory(target) {
  try {
    return (await fs.promises.lstat(target)).isDirectory()
  } catch {
    return false
  }
}

/** Abre sem seguir atalho nem travar em FIFO e confere o descritor aberto; lê o início ou o fim. */
async function readAcceptable(file, from, maxBytes) {
  let handle
  try {
    handle = await fs.promises.open(file, OPEN_FLAGS)
  } catch {
    return null
  }
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.nlink !== 1) return null
    if (typeof process.getuid === 'function' && info.uid !== process.getuid()) return null
    const length = Math.min(info.size, maxBytes)
    const start = from === 'end' ? info.size - length : 0
    const buffer = Buffer.alloc(length)
    let filled = 0
    while (filled < length) {
      const { bytesRead } = await handle.read(buffer, filled, length - filled, start + filled)
      if (bytesRead === 0) break
      filled += bytesRead
    }
    return { text: buffer.subarray(0, filled).toString('utf8'), truncated: start > 0 }
  } catch {
    return null
  } finally {
    await handle.close().catch(() => {})
  }
}

export function createFiles({ workspace }) {
  async function logTail(name, maxBytes) {
    if (typeof name !== 'string' || !LOG_NAMES.has(name)) throw new Error('log não permitido')
    if (!Number.isInteger(maxBytes) || maxBytes < 1) throw new Error('maxBytes inválido')
    const dir = path.join(workspace, 'logs')
    if (!(await isRealDirectory(dir))) return null
    return readAcceptable(path.join(dir, name), 'end', maxBytes)
  }

  async function projectSpecs() {
    let vault
    try {
      vault = await fs.promises.realpath(path.join(workspace, 'vault'))
    } catch {
      return []
    }
    const base = path.join(vault, '02-Projetos-Ativos')
    if (!(await isRealDirectory(base))) return []
    let entries
    try {
      entries = await fs.promises.readdir(base, { withFileTypes: true })
    } catch {
      return []
    }
    const slugs = entries.filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort()
    const specs = []
    for (const slug of slugs) {
      if (specs.length >= MAX_PROJECTS) break
      const spec = await readAcceptable(path.join(base, slug, '01-SPEC.md'), 'start', HEAD_BYTES)
      if (spec) specs.push({ slug, head: spec.text })
    }
    return specs
  }

  return { logTail, projectSpecs }
}
