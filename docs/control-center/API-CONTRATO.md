# Contrato da API — somente leitura (v3.4, 2026-12-01)

Plano: `05-PLANO-API-LEITURA.md`. Node 24, ESM (`.mjs`), **sem dependências externas**.
Testes com `node:test` e `node:assert/strict`. Caminhos relativos a `projetos/openclaw-control-center/`.
Rodar: `node --test tests/server/*.test.mjs`.

**Quem implementa não altera os testes.** Se um teste parecer errado ou impossível, pare e relate.

## Princípio de segurança
Cada capacidade perigosa vive num módulo pequeno, com testes próprios. Os demais módulos **não podem** importar `node:fs`, `node:child_process`, `node:http`/`node:net`, nem usar `import()` dinâmico, `require`, `eval` ou `new Function` (um teste confere os `import` de cada arquivo).

| Módulo | Pode importar |
|---|---|
| `mask.mjs` | nada |
| `app.mjs` | `node:http`, `./mask.mjs` |
| `files.mjs` | `node:fs`, `node:path` |
| `io.mjs` | `node:child_process`, `node:http`, `node:url` |
| `sources.mjs` | `node:path`, `./mask.mjs`, `./files.mjs`, `./io.mjs` |
| `index.mjs` | `node:os`, `node:path`, `./app.mjs`, `./sources.mjs` |

## Módulos
- `server/mask.mjs` → `export function mask(text: string): string`
- `server/files.mjs` → `export function createFiles({ workspace })` → `{ logTail(name, maxBytes), projectSpecs() }`
- `server/io.mjs` → `export function createRealIo({ ollamaUrl, env = process.env, runTimeoutMs = 8000, runMaxBuffer = 5_000_000, fetchTimeoutMs = 3000, fetchMaxBytes = 1_000_000 })` → `{ run, fetchJson, probe }`
- `server/sources.mjs` → `export function createRealSources({ workspace, ollamaUrl, files, run, fetchJson, probe, now })`. Qualquer um dos injetáveis ausente usa o real (`createFiles`, `createRealIo`). `now()` padrão: `Date.now`.
- `server/app.mjs` → `export function createApp({ sources, allowedHosts, sourceTimeoutMs = 15000, cacheMs = 3000 }): http.Server` (não chama `listen`; `allowedHosts` é um array consultado a cada pedido)
- `server/index.mjs` → escuta **somente** em `127.0.0.1`, porta `API_PORT` (padrão 5180; `0` = livre). `allowedHosts`: `127.0.0.1:<porta>`, `localhost:<porta>`, `127.0.0.1:5173`, `localhost:5173`. Variáveis: `API_WORKSPACE` (padrão `~/openclaw-workspace`) e `OLLAMA_BASE_URL` (padrão `http://127.0.0.1:11434`). **Só escreve uma linha**, `listening 127.0.0.1:<porta>`, em stdout; nunca escreve erros de fontes (nem em stdout, nem em stderr).

## `files.mjs`
- `logTail(name, maxBytes)`: `name` precisa ser exatamente `boot.log`, `sentinel.log`, `vault_watcher.log` ou `vault_log.log` (qualquer outro valor **lança**). Devolve `{ text, truncated }` ou `null`.
  - `null` se o arquivo não existe ou não é aceitável: atalho simbólico, hardlink (`nlink !== 1`), não é arquivo comum (pasta, FIFO…) ou dono diferente do processo. Abrir com `O_RDONLY | O_NOFOLLOW | O_NONBLOCK` e conferir com `fstat` **no descritor aberto**. Nunca travar num FIFO.
  - `<workspace>/logs` precisa ser uma pasta real (não atalho); senão tudo é `null`.
  - Lê **somente o fim** (leitura posicional de até `maxBytes`), nunca o arquivo inteiro: um log de mais de 2 GiB funciona. `truncated` é verdadeiro se havia mais bytes antes.
- `projectSpecs()` → `[{ slug, head }]` ordenado por `slug`, no máximo 500 projetos.
  - Base: `<workspace>/vault/02-Projetos-Ativos`. O próprio `<workspace>/vault` pode ser um atalho (é o ambiente real). `02-Projetos-Ativos` precisa ser pasta real; senão (ou se não existir) → `[]`.
  - Entram pastas reais cujo nome não começa com `.`; atalhos são ignorados. Em cada uma, `01-SPEC.md` com as mesmas regras de arquivo aceitável. `head` = até 8192 bytes iniciais, texto.
- Nenhum outro caminho é lido, por nenhum motivo.

## `io.mjs`
- `run(cmd, args, { signal })` → `{ stdout }`; lança em falha. **Somente** estas chamadas exatas são aceitas (qualquer outra lança sem executar nada):
  `ps -eo pid=,args=` · `openclaw agents list --json` · `openclaw sessions --all-agents --json`.
  - `execFile` **sem shell**, com `runTimeoutMs` (mata o processo filho), `runMaxBuffer` e `signal`.
  - Ambiente do filho: somente `PATH`, `HOME`, `LANG`, `LC_ALL` e variáveis que começam com `OPENCLAW_`, tiradas de `env`. Nenhuma outra variável é repassada.
- `fetchJson(url, { signal })` → objeto; `probe(url, { signal })` → boolean (nunca lança). **Só** URLs cuja origem seja a de `ollamaUrl` ou `http://127.0.0.1:18789` (qualquer outra: `fetchJson` lança e `probe` devolve `false`, sem acessar a rede).
  - Redirecionamento (3xx) não é seguido: `fetchJson` lança e `probe` devolve `false`.
  - `fetchTimeoutMs` e limite `fetchMaxBytes` no corpo. Resposta que não é JSON → `fetchJson` lança. `probe`: `true` somente para status 2xx.

## `sources.mjs` (todas async; cada fonte recebe `(arg, { signal })`, em que `arg` é o `limit` só em `logs`)
Dado inexistente é `null` ou estado `unknown`. **Nunca inventar valor.** Estados: `online | working | idle | offline | error | unknown`.

`ollamaUrl` precisa ser `http:` e o hostname exatamente `localhost` ou um IP **literal** de loopback ou RFC 1918 (10/8, 172.16/12, 192.168/16), sem usuário, senha, caminho, query ou fragmento. Qualquer outra coisa (nome que *começa* como IP, `nip.io`, `172.32.x.x`, `100.64.x.x`, `169.254.x.x`, `ftp:`, `0.0.0.0`) faz `createRealSources` **lançar**. URLs derivadas: `new URL('/api/tags', ollamaUrl)`.

- `services()` → `[{ id, name, state, detail }]`, exatamente os ids `ollama`, `gateway`, `vault-watcher`, `sentinel`, `tunnel`.
  - `ollama`: `probe(<ollamaUrl>/api/tags)`. `gateway`: `probe('http://127.0.0.1:18789/')`.
  - Processos, via `run('ps', ['-eo', 'pid=,args='])`: vale o **processo** cujo comando é `vault_watcher.py` (script executado por python), `sentinel.sh run` (script executado pelo bash) ou o executável `cloudflared` com o subcomando `tunnel`. Texto solto dentro de outros comandos (`tail -f vault_watcher.log`, `bash sentinel.sh status`, `cloudflared --version`) **não conta**.
  - Watcher e Sentinela: online/offline. Túnel: `online` ou `idle`. Se o `ps` falhar, esses três ficam `unknown`.
  - `detail` nunca contém linha de comando de processo nem o endereço do Ollama.
- `ollama()` → `{ models: [{ name, sizeVramBytes, contextLength, expiresAt }] }` de `fetchJson(<ollamaUrl>/api/ps)` (`size_vram`, `context_length`, `expires_at`). Campo ausente → `null`. `models` que não seja array → lança. Falha → lança.
- `agents()` → `[{ id, name, model, state, lastActivityAt }]`.
  - Lista de `run('openclaw', ['agents','list','--json'])` (array; outro formato → lança). Sessões de `run('openclaw', ['sessions','--all-agents','--json'])` (`{ sessions: [...] }`; `sessions` que não seja array → falha → todos `unknown` com `lastActivityAt: null`).
  - Vale a sessão de maior `updatedAt` (ms) de cada agente; `lastActivityAt` em ISO 8601 (UTC).
  - `running` com até **120 s** → `working` (121 s → `unknown`); `done` → `idle`; `failed`/`timeout`/`killed` → `error`; sem sessão, sem status, status desconhecido ou `running` antigo → `unknown`.
  - Só `id`, `name`, `model`, `state`, `lastActivityAt`: nunca repassar `agentDir`, `workspace`, `bindings`, chaves ou participantes.
- `usage()` → `{ items: [{ agent, model, inputTokens, outputTokens, sessionsWithTokens, sessionsTotal }], coverage: { sessionsWithTokens, sessionsTotal } }`.
  - Agrupa por **agente + modelo**. "Com tokens" = `inputTokens` ou `outputTokens` numérico. Soma só números; grupo sem nenhum → `null` (nunca 0). Falha ou `sessions` que não seja array → lança.
- `projects()` → `[{ slug, title, specStatus, uiApproved }]` a partir de `files.projectSpecs()`.
  - Só vale o cabeçalho YAML que começa na **primeira linha** e é fechado (aceitar BOM e CRLF). Chave no início da linha; valores com aspas simples ou duplas e comentário ` # …` no fim da linha são aceitos (`status: "aprovado" # ok` vale). Chave indentada **não** vale. Texto do corpo nunca conta.
  - `title`: valor sem aspas ou `null`. `specStatus`: `aprovado`, `pending_approval` ou `null`. `uiApproved`: `true` somente com `ui_aprovada: true`.
- `logs(limit)` → `[{ at, source, level, text }]`.
  - Para cada um dos 4 nomes permitidos (nesta ordem: `boot`, `sentinel`, `vault_watcher`, `vault_log`): `files.logTail(<nome>.log, 262144)`; `null` é ignorado.
  - Se `truncated`, **descartar a primeira linha (parcial)**. Remover ANSI. **Mascarar o texto lido inteiro antes de dividir em linhas** (assim chaves privadas de várias linhas e segredos partidos não escapam). Depois dividir e descartar linhas vazias.
  - `source` = nome sem `.log`. `at`: data ISO 8601 **com fuso** (`Z` ou `±hh:mm`) no começo da linha, com ou sem colchetes, separada por `T` ou espaço, convertida por `toISOString()`; senão `null` (data sem fuso → `null`).
  - `level`: `error` se a linha tiver erro/error/falha/❌; `warn` se tiver aviso/warn; senão `info` (sem diferenciar maiúsculas).
  - Devolve os `limit` mais recentes: concatena na ordem acima, ordena de forma estável por `at` (`null` primeiro) e mantém o fim. `text`: no máximo 500 caracteres, cortado **depois** de mascarado.

## Rotas
`GET /api/health` (data `{ "ok": true }`), `/api/services`, `/api/ollama`, `/api/agents`, `/api/projects`, `/api/logs?limit=N`, `/api/usage`.
Sucesso: `200` com `{ "generatedAt": <ISO>, "data": ... }`, `Content-Type: application/json; charset=utf-8`.
- `limit`: padrão 100, máximo 500; ausente, inválido, não inteiro ou menor que 1 → 100.
- **Todo texto de qualquer resposta passa por `mask`** (percorrer a estrutura inteira; números, booleanos e `null` não mudam).
- Cada fonte é chamada como `fonte(arg, { signal })`. O `signal` é abortado no tempo limite.
- **Cache e junção:** pedidos simultâneos à mesma fonte (e mesmo `limit`) compartilham **uma** chamada. O resultado de sucesso fica em cache por `cacheMs` (`0` desliga o cache, mas a junção continua). Falha nunca fica em cache.

## Segurança (testada)
Ordem das verificações: **Host → origem → método → rota**.
1. `Host` fora de `allowedHosts` → 403, sem chamar fonte. 
2. `Origin` presente e diferente de `http://<algum host permitido>`, ou `Sec-Fetch-Site` diferente de `same-origin`/`none` (`cross-site`, `same-site`) → 403, sem chamar fonte.
3. Método diferente de GET/HEAD → 405 (qualquer rota). HEAD não tem corpo.
4. Rota desconhecida (inclusive `__proto__`, `constructor`) → 404.
- Nunca enviar `Access-Control-Allow-Origin`. Sempre `Cache-Control: no-store` e `X-Content-Type-Options: nosniff` (inclusive em erros).
- Fonte que lança ou passa de `sourceTimeoutMs` → `502` com exatamente `{ "error": "source_unavailable" }`. **Nada é escrito em stdout, stderr nem `console`** com a causa do erro.

## Máscara
O corpo de uma chave ou token cobre o alfabeto base64url e símbolos comuns (`A-Za-z0-9 - _ . ~ + / =`): o segredo some **inteiro**, e não só até o primeiro símbolo. Valor de campo sem aspas some até o próximo espaço ou delimitador (`"`, `&`, `}`), mesmo com `@ : / !`.
O formato da substituição é livre. O que se exige: **o segredo não aparece** (nenhum trecho de 6 ou mais caracteres do corpo da chave) e o texto ao redor continua.
- Chaves por prefixo: `sk-`, `sk-or-v1-`, `gsk_`, `AIza`, `ghp_`, `github_pat_`, `xoxb-`, `hf_`; JWT; `Bearer x`; `Basic x`; bloco de chave privada de **qualquer tipo** (`RSA`, `EC`, `DSA`, `OPENSSH`, `PGP`, `PRIVATE KEY`, `ENCRYPTED PRIVATE KEY`; inteiro, mesmo sem o `END`); um `END … PRIVATE KEY` **sem** `BEGIN` apaga tudo desde o início do texto até ele; credenciais em URL (`://usuario:senha@`).
- Campos cujo nome termina em `password`, `passwd`, `senha`, `secret`, `token`, `api_key`, `apikey`, `api-key`, `auth`, `credential(s)` (com prefixos, sem diferenciar maiúsculas) e variáveis no estilo `.env` terminadas em `_KEY` (somente maiúsculas, ex.: `STRIPE_KEY=`), nas formas `campo=valor`, `campo: valor`, `"campo": "valor"`, aspas simples e valor entre aspas com espaços (o valor inteiro some).
- IPs internos: 10/8, 172.16/12, 192.168/16, **100.64/10**, IPv6 `fc00::/7` e `fe80::/10`. `127.0.0.1` pode aparecer.
- Telefones brasileiros, só os **4 últimos** dígitos podem ficar visíveis: com `+55` ou sem; com espaços, hífen ou parênteses; `11987654321` (11 dígitos, DDD + 9 + 8); antes de `@s.whatsapp.net`. **Não** são telefone: números soltos de 10 dígitos, de 13 dígitos que não começam com `55`, PIDs, contagens e timestamps (`1795474394`, `1795474394676`).
- **Texto comum volta idêntico**: `primary key: id_cliente`, `monkey: banana`, `sorted(x, key=lambda i: i)`, datas ISO, `127.0.0.1:18789`, `PID 489147`, `1459 blocos`, IPs públicos (`8.8.8.8`) e `172.32.0.1`.

## Etapa 3 (informativo)
O servidor estático local repassará **somente** `GET`/`HEAD` de `/api/*` para a porta da API, validando `Host` e `Origin` por conta própria. O preview público **nunca** repassa a API.


## Decisões da revisão da etapa 1 (v3.1)
- Sessões sem `agentId` são ignoradas em `agents`; em `usage`, sem `model` entram num grupo `unknown`; `updatedAt` não numérico é ignorado.
- `at` é comparado como **instante** (não como texto); empate mantém a ordem original (estável).
- `Origin` vazio ou `Host` repetido → 403. `http://[::1]:11434` **não** é aceito como origem (só o host literal da configuração e o gateway `127.0.0.1:18789`).
- `ps` é o do `PATH`; `/bin/ps` e `cmd` com espaços são recusados (cada argumento é comparado separadamente).
- Dono do arquivo (uid) é conferido, mas **não é testado** sem root; melhorias para a etapa 3 ou backlog 2B: `node --permission`, matar o grupo de processos filhos, cache com tamanho limitado, TOCTOU em pastas intermediárias.

## Ajustes v3.2
- `Basic x` só mascara quando `x` parece credencial: tem 8 ou mais caracteres **e** pelo menos um dígito, `+`, `/` ou `=`; a frase comum "Basic authentication" volta idêntica. `Bearer x` mascara qualquer token de 8 ou mais caracteres.
- JWT sem assinatura (`eyJ….eyJ….`) também some. Chaves por prefixo cobrem `. ~ + / =` no corpo.
- Em `sources.logs`, o ANSI sai **antes** de mascarar (testado com segredo colorido e partido por cor).
- `Origin:` vazio e `Host` repetido → 403 (testado por HTTP cru).
- `usage`: sessão sem `agentId` é ignorada (igual a `agents`).
- Dica: o teste do gateway só roda com a porta 18789 livre; para rodá-lo aqui use `unshare -rn` com `lo` ligado.

## Ajustes v3.3 (revisões da etapa 2) — testes em `fix-e2.test.mjs`
- **Telefone:** `-`, `.` ou espaço entre qualquer bloco (inclusive depois do 9); só os 4 últimos dígitos ficam.
- **JSON escapado** (`{\"password\":\"x\"}`): o valor some.
- **Mais prefixos:** `sk_live_`, `rk_live_`, `AKIA…`, `glpat-`, `xapp-`, `npm_`, token do Telegram (`<id>:AA…`).
- **Mais campos:** `aws_secret_access_key`, `*_PASS`, `pwd`, `pass`, `*_key` em minúsculas, `Authorization: Token x`, `Cookie:`/`Set-Cookie:` (valor do cookie), flags `--token x`/`--password x`, `redis://:senha@` (usuário vazio). `Bearer` de 7 caracteres é texto comum; 8 ou mais é credencial. Não podem mudar: `compass: north`, `pwd é um comando`, `cookie banner exibido`.
- **Custo linear** no bloco de chave privada (256 KiB de `END` repetido em menos de 40 ms).
- **`maskDeep`** mascara também o valor quando o NOME da chave é sensível (`password`, `api_key`…).
- **Agentes e uso:** `model` objeto → `model.primary` (string; senão `null`/`unknown`); ids de agente repetidos viram um (vale o primeiro); `running` com `updatedAt` no futuro → `unknown`; token negativo é ignorado; sessão sem `agentId` é ignorada em `usage`.
- **Datas impossíveis** (`2026-02-31`, `T24:00`) → `null`, nunca normalizadas.
- **PATH do filho** só com pastas absolutas fora de `/mnt/`; vazias, relativas e `/mnt/*` são descartadas.
- **URL com usuário e senha** em `fetchJson`/`probe` é recusada sem acessar a rede.
- **Backlog 2B (fora desta rodada):** cache com expulsão, grupo de processos filhos, TOCTOU em pastas intermediárias, dono do arquivo.

## Ajustes v3.4 (2ª revisão da etapa 2) — testes em `fix-e2b.test.mjs`
- **Cookie e Authorization** somem em qualquer forma, inclusive JSON (`{"cookie":"…"}`, `{"authorization":"…"}`, escapado) e `Authorization: <token sem esquema>` / `ApiKey x`.
- **Nomes camelCase** (`secretKey`, `privateKey`, `accessKey`, `sessionKey`) e `passphrase` são campos sensíveis.
- **Flags:** `--secret-key`, `--access-key`, `--private-key`, `--pass`, `--pwd`, `--auth` (com espaço ou `=`) e `-pSENHA` (estilo mysql).
- **URL só com usuário** (`https://TOKEN@host`) é credencial; e-mail comum (`fulano@exemplo.com`) e `a@b` no caminho NÃO.
- **Prefixos:** `sk_test_`, `whsec_`, `ASIA…`; Telegram com 8 a 10 dígitos antes de `:AA`.
- **`Basic x`** também mascara quando `x` tem 12 ou mais caracteres base64 com maiúscula e minúscula (ex.: `dXNlcjpwYXNzd29yZA`); "Basic authentication" e "Basic Authentication" continuam texto comum.
- **`maskDeep`:** número e booleano sob chave sensível viram `[REDACTED]`; o sensível propaga para dentro de arrays/objetos; chaves de objeto também são mascaradas; profundidade acima do limite → `null`; **referência compartilhada ou ciclo não trava** (visitados, sem custo exponencial).
- **PATH:** nenhuma entrada `/mnt` no ambiente do filho; sem pasta boa, `openclaw` falha (estado `unknown`).
- **Agentes:** `updatedAt` fora do intervalo de datas é ignorado; em empate de `updatedAt` vale a primeira sessão da lista.
