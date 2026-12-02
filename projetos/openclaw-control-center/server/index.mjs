// Ponto de entrada. Escuta só em 127.0.0.1 e escreve uma única linha em stdout.
import os from 'node:os'
import path from 'node:path'
import { createApp } from './app.mjs'
import { createRealSources } from './sources.mjs'

const DEFAULT_PORT = 5180
const DEV_HOSTS = ['127.0.0.1:5173', 'localhost:5173']

// Nada de pilha de erro em stderr: a causa pode conter dados sensíveis.
process.on('uncaughtException', () => process.exit(1))
process.on('unhandledRejection', () => {})

function readPort(value) {
  if (value === undefined || value === '') return DEFAULT_PORT
  const port = Number(value)
  return Number.isInteger(port) && port >= 0 && port <= 65535 ? port : DEFAULT_PORT
}

const workspace = process.env.API_WORKSPACE || path.join(os.homedir(), 'openclaw-workspace')
const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
const allowedHosts = [...DEV_HOSTS]

let server
try {
  const sources = createRealSources({ workspace, ollamaUrl })
  server = createApp({ sources, allowedHosts })
} catch {
  process.exit(1)
}
server.on('error', () => process.exit(1))
server.listen(readPort(process.env.API_PORT), '127.0.0.1', () => {
  const { port } = server.address()
  allowedHosts.unshift(`127.0.0.1:${port}`, `localhost:${port}`)
  process.stdout.write(`listening 127.0.0.1:${port}\n`)
})
