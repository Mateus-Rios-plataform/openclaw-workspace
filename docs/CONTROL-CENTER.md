# OpenClaw Control Center

Painel web para acompanhar o ecossistema: serviços (Ollama, gateway, túnel), agentes e seu estado, uso por provedor,
projetos e aprovações, e o fim dos logs. Fica em `projetos/openclaw-control-center/`.

- **Front-end:** React + Vite + TypeScript + Tailwind, estilo Apple ("frosted glass"), com dados simulados em `src/mocks/`.
- **API:** `server/`, em Node puro (sem dependências), **somente leitura**, em `127.0.0.1:5180`. O contrato completo
  (rotas, formatos, regras de máscara) está em [control-center/API-CONTRATO.md](control-center/API-CONTRATO.md).

## Rodar

```bash
cd projetos/openclaw-control-center
npm install
npm run dev            # painel em http://localhost:5173 (dados simulados)
node server/index.mjs  # API local em http://127.0.0.1:5180 (variáveis: API_PORT, API_WORKSPACE, OLLAMA_BASE_URL)
```

`scripts/boot_dashboard.sh` serve o `dist/` com o `static_server.py`. A ligação do painel à API real e o selo
"Dados reais · somente leitura" fazem parte das próximas etapas do plano.

## Rotas da API (GET)

`/api/health`, `/api/services`, `/api/ollama`, `/api/agents`, `/api/projects`, `/api/logs?limit=N`, `/api/usage`.
`HEAD` também é aceito; qualquer outro método responde 405; `Host` ou `Origin` estranhos, 403; falha de fonte, 502 `source_unavailable`.

## Módulos da API

| Módulo | Capacidade |
|---|---|
| `mask.mjs` | máscara de segredos, telefones e IPs (sem imports) |
| `files.mjs` | **único** que lê arquivos (4 logs permitidos e `01-SPEC.md`; sem links, hardlinks nem FIFO) |
| `io.mjs` | **único** que roda processos (3 chamadas exatas) e fala com rede (Ollama e gateway local) |
| `sources.mjs` | monta cada rota a partir de `files` e `io` |
| `app.mjs` | HTTP: Host, Origin, método, cache, junção de pedidos, máscara final |
| `index.mjs` | escuta em `127.0.0.1` |

## Testes

```bash
node --test tests/server/*.test.mjs     # ~100 testes; um confere os imports de cada módulo
```

O desenvolvimento seguiu TDD com revisão por subagentes: contrato → testes que falham → implementação por outra
sessão → revisão de código e de segurança com mutantes.
