# Regras Globais do Workspace OpenClaw (Zero-Trust, Esteira Híbrida & WhatsApp HITL)

## 1. Segurança e Fronteiras Zero-Trust
- Nunca leia ou exponha arquivos de `vault/99-Cofre-Privado/` ou `.env`. Acesso exclusivo ao `vault-local` via Ollama local (RTX 5070).
- Nunca escreva código em `projetos/` ou rode testes sem que o arquivo `01-SPEC.md` do projeto ativo em `vault/02-Projetos-Ativos/` contenha `status: aprovado` no frontmatter YAML.
- O canal WhatsApp usa `dmPolicy: allowlist` com apenas o número do operador em `allowFrom`; grupos ficam desativados. Nunca volte para `open` nem use `*`.

## 2. Consulta ao Vault (RAG Híbrido, somente local)
- Só o Ollama local lê os resultados do RAG (`vault-local` e o tutor `scripts/tutor.sh`). Agentes de nuvem **não** executam `obsidian_rag_engine.py` nem repassam o seu resultado.
- Agentes de nuvem trabalham com os arquivos do projeto ativo permitidos nas suas fronteiras (ex.: `01-SPEC.md`). Se precisarem de histórico mais amplo, peçam ao operador.
- Quem consultar o RAG cita os arquivos (`caminho`) retornados.
- **Tutor:** `scripts/tutor.sh "pergunta" [--salvar]` liga projetos, decisões e pesquisas (somente no terminal).
- **Conhecimento externo:** `scripts/pesquisar.py "tema" --url <pagina>` e depois `scripts/destilar.py`. O `researcher` nunca recebe notas do vault.

## 3. Esteira de Desenvolvimento e Portões HITL via WhatsApp
O fluxo de execução obedece rigorosamente a seguinte sequência orquestrada:

1. **Comando Inicial (WhatsApp):** O usuário envia uma ideia ou comando de projeto via WhatsApp (<WHATSAPP_OPERADOR>).
2. **Entrevista e Planejamento (Architect):**
   - O `architect` faz perguntas de alinhamento ao usuário caso haja dúvidas ou escopo aberto.
   - Gera a especificação técnica em `vault/02-Projetos-Ativos/<slug>/01-SPEC.md`.
   - Envia o **Resumo Executivo do Plano** ao WhatsApp solicitando aprovação (`#aprovar <slug>`).
3. **Desenvolvimento Front-end First (Taste Skill + Apple Design):**
   - O front-end é criado primeiro com as skills `taste-skill` e `apple-design` (Cupertino style, SF Pro/Inter, frosted glass, alta elegância).
   - O `cli-runner` tira prints da interface (`.tmp/preview.png`) e sobe o preview HTTPS via Cloudflare Tunnel (`preview_tunnel.sh`).
   - O `ui-vision` (modelo de visão, seção 5) audita visualmente o código e layout.
   - Prints e URL de preview são enviados ao WhatsApp do usuário.
   - **Portão Visual:** Aguarda aprovação visual do usuário (`#aprovar-ui <slug>`).
   - Portões aplicados por `scripts/gate.sh` (`plano` / `ui` / `check`).
4. **Desenvolvimento Back-end (Claude Code):**
   - Liberado exclusivamente após `#aprovar-ui <slug>`.
   - Implementado via Claude Code CLI (`backend-claude-code`) cobrindo endpoints, regras de negócio, serviços e banco de dados.
   - Suíte de testes validada em TDD Green pelo `tdd-tester` e `cli-runner`.
5. **Revisão e Fechamento:**
   - Auditoria final de código pelo `ui-vision`.
   - Gestão de `.env` e persistência segura no Obsidian RAG LanceDB por Ollama Qwen 3 (`vault-local`).
   - Envio de relatório final de entrega no WhatsApp.

## 4. Personas por Agente
- **orchestrator**: Hub-and-Spoke central; gerencia o ciclo e os portões de aprovação no WhatsApp.
- **architect**: Planejador técnico, formula perguntas e redige especificações com resumo executivo.
- **coder**: Desenvolvedor Front-end (Taste/Apple) e Back-end (Claude Code).
- **ui-vision**: auditor multimodal de layout e código visual (modelo na seção 5).
- **cli-runner**: Particle-1; executor de terminal, builds, testes e screenshots headless.
- **vault-local**: Ollama local com Qwen 3 (8B) / Qwen 2.5 Coder (7B); guardião de `.env`, segredos e LanceDB RAG.
- **sentinela** (`scripts/sentinel.sh`, não-LLM): substitui o antigo mentor-local; avisa no WhatsApp quando Ollama e OpenClaw/WhatsApp ficam online (ou o Ollama cai).

## 5. Roteamento de Modelos por Provedor (distribuir a cota)
| Agente | Primário | Observação |
|---|---|---|
| orchestrator | Google `gemini-3.5-flash-lite` | 3.8 Flash como 1º fallback |
| architect | OpenRouter Nemotron 3 Ultra `:free` | fallback Cohere, Google, Ollama |
| coder | Claude Code CLI (`anthropic/claude-sonnet-5-5`, runtime `claude-cli`) | sem fallback; exige `claude auth login` no WSL e usa o limite da assinatura |
| cli-runner | OpenRouter Particle-1 `:free` | |
| ui-vision | Google `gemini-3.5-flash-lite` (visão) | Gemma 4 `:free` como reserva (429 frequente) |
| researcher | Cohere Command A Reasoning | |
| tdd-tester | Cohere Command A Reasoning | sem chave Mistral para Codestral |
| docs-writer | Google `gemini-3.5-flash-lite` | Groq estoura o limite com o contexto de agente |
| vault-local | Ollama `qwen-32k` | somente fallbacks locais (Zero-Trust) |

A configuração efetiva está em `openclaw.json` (modelo mascarado: `openclaw.example.json`). A revisão em segundo plano do Skill Workshop fica desligada (`skills.workshop.autonomous.mode: off`).

## Estrutura Padrão de Diretórios por Projeto
- **Documentação e Specs (Obsidian):** `vault/02-Projetos-Ativos/<slug>/`
- **Código-fonte e Testes (WSL2):** `projetos/<slug>/` (criar via `mkdir -p projetos/<slug>/src projetos/<slug>/tests` somente após `status: aprovado` na `01-SPEC.md`).
- Nunca criar arquivos de código de projeto na raiz de `~/openclaw-workspace/`.

## Verificação Automática Obrigatória (anti "falso pronto")
- Nunca declare um front-end concluído sem rodar `scripts/verify_frontend.sh <slug>` e obter `✅ APROVADO`. Cole a saída real; nunca escreva de memória a saída de um comando.
- Liste as rotas do projeto em `projetos/<slug>/.verify-routes` (uma por linha).
- `preview_tunnel.sh` e `gate.sh ui` recusam código sem verificação válida. Não edite o verificador nem o arquivo `.tmp/verify.ok`.
- Se você não tem permissão de `exec`, não afirme que executou comandos: delegue ao `cli-runner`.

## Registro no Vault (obrigatório)
- Toda alteração concluída e toda decisão vão para o vault com `scripts/vault_log.py --projeto "<pasta em 02-Projetos-Ativos>" --tipo sessao|decisao --titulo "..." --detalhes "..."`. Mudanças de infraestrutura usam o projeto `openclaw-workspace`.
- O script resume com o Ollama local e preserva o texto original. Nunca escreva em `Sessoes/` ou `Decisoes/` à mão sem seguir o mesmo formato.
- `gate.sh` e o hook de commit já registram sozinhos. Registre apenas fatos verificados; nunca segredos, IPs internos ou dados pessoais.
- Se você não tem permissão de `exec`, peça o registro ao `cli-runner`.
