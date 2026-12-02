# OpenClaw Workspace — esteira de desenvolvimento com agentes de IA, aprovações humanas e "segundo cérebro"

Um workspace para o [OpenClaw](https://github.com/openclaw) que transforma uma ideia enviada por WhatsApp em um projeto
entregue por uma **equipe de agentes de IA**, com **portões de aprovação humana** (plano e visual), **verificação real**
do front-end, **preview público temporário** e um **vault do Obsidian** que funciona como memória e base de
conhecimento. Tudo roda na sua máquina (Linux ou WSL2); só o que você decidir vai para a nuvem.

> **Estado do projeto:** experimental, usado e evoluído por uma pessoa. Funciona de ponta a ponta no ambiente
> descrito em [docs/INSTALACAO.md](docs/INSTALACAO.md), mas trate como ponto de partida, não como produto pronto.
> Os dados pessoais foram removidos desta cópia; veja [docs/SEGURANCA.md](docs/SEGURANCA.md).

## O que existe aqui

| Parte | O que é | Onde |
|---|---|---|
| **Agentes** | 8 papéis (orquestrador, arquiteto, coder, cli-runner, ui-vision, researcher, tdd-tester, docs-writer) mais o `vault-local` (Ollama), com personas, regras e roteamento por provedor para distribuir cota | `*/AGENTS.md`, `SOUL.md`, `IDENTITY.md`, `AGENTS.md` |
| **Skills** | 47 skills reutilizáveis (spec, TDD red/green, revisão, design, vault, preview…) | `skills/` |
| **Esteira com portões** | `#aprovar <slug>` (plano) e `#aprovar-ui <slug>` (visual) gravados por script no estado do projeto, não por uma resposta de chat; o script não identifica quem o chama (limite conhecido em [`docs/SEGURANCA.md`](docs/SEGURANCA.md)) | `scripts/gate.sh` |
| **Prova real do front-end** | build + rotas + prints + impressão digital com carimbo assinado; falha fechada | `scripts/verify_frontend.sh` |
| **Preview seguro** | publica só o build estático por um túnel Cloudflare, sem expor o projeto | `scripts/preview_tunnel.sh`, `scripts/static_server.py` |
| **Sentinela** | monitor leve (sem LLM) que avisa no WhatsApp quando Ollama e Gateway ficam online ou caem | `scripts/sentinel.sh` |
| **Segundo cérebro** | registro automático de sessões e decisões no vault, RAG 100% local, tutor local, pesquisa destilada em notas | `scripts/vault_log.py`, `obsidian_rag_engine.py`, `tutor.sh`, `pesquisar.py`, `destilar.py` |
| **OpenClaw Control Center** | painel web (React) e API **somente leitura** para ver serviços, agentes, uso, projetos e logs | `projetos/openclaw-control-center/` |

## Como funciona (resumo)

```
 WhatsApp ──► orchestrator ──► architect ──► 01-SPEC.md ──► resumo no WhatsApp
                                                         │
                                          #aprovar <slug> ◄─ você  (gate.sh plano)
                                                         ▼
   coder (front-end first: taste-skill + apple-design) ──► verify_frontend.sh (prova real)
                                                         ▼
        prints + preview HTTPS (Cloudflare Tunnel) ──► WhatsApp
                                                         │
                                       #aprovar-ui <slug> ◄─ você  (gate.sh ui)
                                                         ▼
     back-end (Claude Code) + testes em TDD (red → green) ──► revisão ──► relatório final
```

Cada passo e cada regra estão em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Requisitos

- Linux ou **Windows com WSL2** (Ubuntu recomendado), `bash`, `python3` ≥ 3.10, `node` ≥ 20 (testado com 24), `git`, `curl`, `ss`
- [OpenClaw CLI](https://github.com/openclaw) instalado e com o gateway configurado
- [Ollama](https://ollama.com) (local; GPU recomendada) com um modelo de chat e `nomic-embed-text` (embeddings do RAG)
- Opcional: `cloudflared` (preview público), Obsidian (para ler o vault), `gh` (GitHub), chaves de provedores
  de modelos (Google, Cohere, OpenRouter, Anthropic) conforme o roteamento escolhido
- Um número de WhatsApp só seu, para o canal de comandos (`dmPolicy: allowlist`)

Instalação passo a passo: [docs/INSTALACAO.md](docs/INSTALACAO.md).

## Início rápido

```bash
git clone <este-repositorio> openclaw-workspace && cd openclaw-workspace
bash scripts/setup.sh                      # cria config/local.env e a pasta do vault de exemplo
cp openclaw.example.json openclaw.json     # preencha as chaves por variável de ambiente (nunca no arquivo)
$EDITOR config/local.env                   # OLLAMA_BASE_URL, WHATSAPP_TARGET
bash scripts/start_system.sh               # sobe Ollama check, watcher, gateway e Sentinela
bash scripts/status_system.sh              # confere tudo
```

## Testes

```bash
python3 -m unittest discover -s scripts/tests -p 'test_*.py'          # use .venv/bin/python3 para incluir RAG e watcher
cd projetos/openclaw-control-center && node --test tests/server/*.test.mjs   # API do Control Center
```

## Segurança em uma frase

Zero-Trust: segredos e o cofre do vault nunca são lidos por agentes de nuvem; aprovações são **portões
determinísticos** (script, não texto); o preview publica só `dist/`; a API do painel é somente leitura, escuta só em
`127.0.0.1` e mascara segredos, telefones e IPs. Detalhes e limites conhecidos em [docs/SEGURANCA.md](docs/SEGURANCA.md).

## Documentação

- [Arquitetura e fluxo](docs/ARQUITETURA.md) · [Instalação](docs/INSTALACAO.md) · [Segurança](docs/SEGURANCA.md)
- [Vault / segundo cérebro](docs/VAULT.md) · [Control Center](docs/CONTROL-CENTER.md)
- [Como contribuir](CONTRIBUTING.md)

## Licença

[MIT](LICENSE). Use por sua conta e risco: este projeto executa comandos, abre túneis e conversa com serviços de IA.
