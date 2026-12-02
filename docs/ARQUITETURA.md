# Arquitetura

## Visão geral

O OpenClaw roda um **gateway** local que conecta canais (WhatsApp) a **agentes**. Cada agente é uma pasta com
`AGENTS.md` (regras), `SOUL.md` (tom), `IDENTITY.md` e `USER.md`, mais acesso às skills em `skills/`
(link simbólico `<agente>/skills -> ../skills`). O que um agente pode usar (ferramentas, rede, execução) é definido
em `openclaw.json` (modelo mascarado em `openclaw.example.json`).

```
WhatsApp (só o seu número)         Windows/WSL2                            Nuvem (opcional)
        │                     ┌──────────────────────────┐            ┌────────────────────┐
        └──────────────►      │ OpenClaw gateway :18789  │ ─────────► │ Google / Cohere /  │
                              │  orchestrator  architect │            │ OpenRouter /       │
                              │  coder  cli-runner  …    │ ◄───────── │ Anthropic          │
                              └──────┬───────────┬───────┘            └────────────────────┘
                                     │           │
                          scripts/ (portões,     └──► Ollama local (vault-local, RAG, tutor)
                          verificação, preview)            │
                                     │                     ▼
                                     └────────────► Vault Obsidian (segundo cérebro)
```

## Agentes e roteamento de modelos

A cota é distribuída entre provedores para não depender de um só. O roteamento abaixo é o **exemplo** do projeto;
ajuste em `openclaw.json`.

| Agente | Função | Modelo primário (exemplo) |
|---|---|---|
| orchestrator | hub central, ciclo e portões no WhatsApp | Google `gemini-3.5-flash-lite` |
| architect | entrevista, `01-SPEC.md` e resumo executivo | OpenRouter Nemotron `:free` |
| coder | front-end (taste/apple) e back-end (Claude Code) | Claude Code CLI (`claude-sonnet-5-5`) |
| cli-runner | terminal, builds, testes, prints headless | OpenRouter Particle-1 `:free` |
| ui-vision | auditoria visual multimodal | Google `gemini-3.5-flash-lite` |
| researcher | pesquisa web; recomendado isolar em `researcher-sandbox/` com só `web_fetch` (configure no seu `openclaw.json`) | Cohere Command A Reasoning |
| tdd-tester | testes (fase red) | Cohere Command A Reasoning |
| docs-writer | documentação | Google `gemini-3.5-flash-lite` |
| vault-local | guardião de segredos e RAG | Ollama local (só fallbacks locais) |

## A esteira (com portões)

1. **Comando** por WhatsApp. O `orchestrator` classifica a intenção.
2. **Planejamento:** o `architect` entrevista e grava `vault/02-Projetos-Ativos/<slug>/01-SPEC.md`, com resumo no WhatsApp.
3. **Portão do plano:** `#aprovar <slug>` → `scripts/gate.sh plano <slug>` grava `status: aprovado`, quem aprovou e a data
   no frontmatter. **Sem isso, nenhum agente escreve código em `projetos/` nem roda testes.**
4. **Front-end primeiro** (`taste-skill` + `apple-design`). O front-end só é dado como pronto depois de
   `scripts/verify_frontend.sh <slug>` devolver `✅ APROVADO` (build real, rotas abertas, prints, impressão digital).
5. **Preview:** `scripts/preview_tunnel.sh start <slug>` publica só o build estático por um túnel Cloudflare; prints e
   URL vão ao WhatsApp.
6. **Portão visual:** `#aprovar-ui <slug>` → `gate.sh ui <slug>`; recusa código sem verificação válida.
7. **Back-end** via Claude Code, em **TDD**: testes primeiro (red), implementação por outra sessão (green).
8. **Revisão e fechamento:** revisão de código e de segurança, registro no vault, relatório final.

## Scripts principais

| Script | Para que serve |
|---|---|
| `start_system.sh` / `stop_system.sh` / `status_system.sh` | sobe, para e confere o ecossistema |
| `start_gateway.sh` | inicia o gateway do OpenClaw |
| `gate.sh plano\|ui\|check` | portões de aprovação determinísticos |
| `verify_frontend.sh <slug>` | prova real do front-end (falha fechada) |
| `preview_tunnel.sh start\|stop <slug>` | preview público temporário do `dist/` |
| `static_server.py` | servidor estático somente leitura (SPA, `Host` checado, sem seguir links) |
| `sentinel.sh` | avisa no WhatsApp quando Ollama/Gateway sobem ou caem |
| `notify.sh` | envia mensagem e imagens ao operador |
| `run_agent.sh <agente> "<tarefa>"` | chama um agente (RAG só para o `vault-local`) |
| `vault_log.py`, `vault_log_bg.sh` | registra sessões e decisões no vault (Ollama só resume) |
| `obsidian_rag_engine.py`, `vault_watcher.py` | RAG híbrido local (LanceDB + BM25) e indexação |
| `tutor.sh`, `pesquisar.py`, `destilar.py`, `indice_neural.py` | tutor local, pesquisa → notas atômicas, mapa neural |
| `instalar_git_hooks.sh` | instala hooks fora do repositório (registro automático no commit) |
| `exportar_publico.py` | monta uma cópia limpa para publicação (remove dados pessoais) |

## Decisões de projeto

- **Portão é código, não conversa:** um agente não pode "aprovar" falando; só o script grava o estado.
- **Falhar fechado:** na dúvida (verificador, túnel, leitura de pasta) o resultado é recusa.
- **Local por padrão:** RAG, tutor e registro do vault usam o Ollama local. Agentes de nuvem recebem só a tarefa.
- **Mínimo de poder por componente:** na API do Control Center, só um módulo fala com processos e rede e só outro lê
  arquivos; um teste confere os `imports` de cada módulo.
