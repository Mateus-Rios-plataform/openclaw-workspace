# Instalação

Testado em **Windows 11 + WSL2 (Ubuntu)**, com o Ollama rodando no Windows (GPU NVIDIA) e o OpenClaw no WSL.
Em Linux puro é o mesmo caminho, com o Ollama em `127.0.0.1`.

## 1. Pré-requisitos

| Item | Observação |
|---|---|
| `bash`, `git`, `curl`, `ss` (iproute2), `python3` ≥ 3.10 | `sudo apt install git curl iproute2 python3 python3-venv` |
| `node` ≥ 20 (testado com 24) | recomendo [nvm](https://github.com/nvm-sh/nvm) |
| **OpenClaw CLI** | siga a documentação oficial; confirme com `openclaw --version` |
| **Ollama** + modelos | `ollama pull nomic-embed-text` (embeddings) e um modelo de chat de sua escolha |
| `cloudflared` (opcional) | só para o preview público; sem ele, o preview fica desligado |
| Obsidian (opcional) | para navegar o vault |
| Claude Code (opcional) | runtime do `coder` (`claude auth login` no mesmo ambiente do OpenClaw) |
| Contas de provedores (opcional) | Google AI Studio, Cohere, OpenRouter: há camadas gratuitas |

## 2. Clonar e configurar

```bash
git clone <este-repositorio> openclaw-workspace
cd openclaw-workspace
bash scripts/setup.sh          # confere dependências, cria config/local.env e um vault de exemplo
```

Edite `config/local.env` (fora do Git):

```ini
OLLAMA_BASE_URL=http://127.0.0.1:11434   # ou o IP do Windows, se o Ollama roda lá
WHATSAPP_TARGET=+55XXXXXXXXXXX           # seu número, formato internacional
```

## 3. Configuração do OpenClaw

```bash
cp openclaw.example.json openclaw.json
```

- Os campos `apiKey`/`token` vêm como `<REDACTED>`. **Não** escreva chaves no arquivo: exporte-as no ambiente do
  gateway (por exemplo `GOOGLE_API_KEY`, `COHERE_API_KEY`, `OPENROUTER_API_KEY`), conforme a documentação do OpenClaw.
- `workspace` aponta para `<WORKSPACE_DIR>`: troque pelo caminho absoluto desta pasta.
- Em `channels.whatsapp`, mantenha `dmPolicy: "allowlist"` com **apenas o seu número** em `allowFrom`, e grupos
  desativados. Nunca use `open` nem `*`.
- Pareie o WhatsApp pelo fluxo do próprio OpenClaw (QR code). As credenciais ficam em `credentials/` (ignorado pelo Git).
- Ajuste os modelos de cada agente (tabela em [ARQUITETURA.md](ARQUITETURA.md)); sem chave de um provedor, o fallback
  do agente é usado.

## 4. Vault (segundo cérebro)

Aponte `vault` para o seu vault do Obsidian (ou use o de exemplo criado pelo `setup.sh`):

```bash
ln -sfn "/caminho/do/seu/vault" vault
```

Estrutura esperada em [VAULT.md](VAULT.md). Para o RAG local:

```bash
python3 -m venv .venv && .venv/bin/pip install lancedb rank-bm25 watchdog pyyaml requests   # dependências do RAG e do watcher
bash scripts/instalar_git_hooks.sh                                # opcional: registro automático no commit
```

## 5. Subir o ecossistema

```bash
bash scripts/start_system.sh    # checa Ollama, sobe o watcher, o gateway e a Sentinela
bash scripts/status_system.sh   # painel de status no terminal
bash scripts/stop_system.sh     # para tudo
```

No Windows, `scripts/boot_dashboard.sh` sobe o ecossistema e o painel (`http://localhost:5173`) no logon; ele é
chamado por um lançador na pasta Startup do Windows (um `.vbs`/atalho que executa `wsl bash <caminho>/scripts/boot_dashboard.sh`; ele não está neste repositório).

## 6. Control Center (opcional)

Veja [CONTROL-CENTER.md](CONTROL-CENTER.md).

## 7. Testes

```bash
# com a .venv criada (passo 4), para incluir os testes do RAG e do watcher:
.venv/bin/python3 -m unittest discover -s scripts/tests -p 'test_*.py'
( cd projetos/openclaw-control-center && node --test tests/server/*.test.mjs )
```

O teste do gateway da API se pula sozinho quando a porta 18789 já está em uso (o gateway real). Alguns testes
Python dependem de `ss` e `mkfifo`.

## Solução de problemas

- **Sem resposta no WhatsApp:** `openclaw channels status`, e confira se o número em `allowFrom` é exatamente o seu.
- **Ollama inacessível no WSL:** use o IP do host Windows em `OLLAMA_BASE_URL` e libere a porta 11434.
- **Gate recusa:** `scripts/gate.sh check <slug> plano` (ou `ui`) diz se o portão está aberto; `verify_frontend.sh <slug>` mostra por que a verificação falhou.
- **"build não executado: bwrap não encontrado":** o build roda isolado e exige o bubblewrap (`sudo apt install bubblewrap`).
  Se o build precisar de rede, rode `npm install` antes; só use `OPENCLAW_BUILD_SEM_ISOLAMENTO=1` sabendo do risco.
- **"SEM VERIFICAÇÃO VÁLIDA" depois de atualizar:** o carimbo antigo (só o hash) não vale mais; rode `scripts/verify_frontend.sh <slug>`
  de novo. A chave do carimbo é criada na primeira verificação em `~/.config/openclaw/verify.key` (modo 0600); se ela
  tiver permissão aberta, rode `chmod 600` nela.
