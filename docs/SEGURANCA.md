# Segurança

Este projeto coloca agentes de IA para escrever e executar código. A segurança é parte do desenho, não um extra.

## Princípios

1. **Zero-Trust.** Nenhum agente de nuvem lê o cofre do vault (`99-Cofre-Privado/`), `.env` ou credenciais. Só o Ollama
   local consulta o RAG; agentes de nuvem recebem a tarefa e os arquivos do projeto ativo.
2. **Portões determinísticos.** Aprovar é gravar estado por script (`gate.sh`), nunca "uma resposta de chat". Sem
   `status: aprovado` na spec, não há código nem testes em `projetos/`.
3. **Falhar fechado.** Verificador, túnel e leitura de pastas recusam na dúvida.
4. **Menor poder.** Cada componente recebe só o que precisa (ferramentas por agente, imports por módulo na API).
5. **Texto lido é dado, não instrução.** Logs, páginas e arquivos nunca mudam as regras do agente.

## Canal WhatsApp

`dmPolicy: allowlist` com um único número em `allowFrom`; grupos desativados. Qualquer outra pessoa é ignorada.

## Portões e verificação

- `gate.sh plano|ui|check`: só avança com spec aprovada e, para o visual, com verificação válida do front-end.
- `verify_frontend.sh`: roda build e abre as rotas num navegador headless; calcula uma **impressão digital** do projeto
  (inclui `dist/`) em estado privado fora do repositório. Mudou o código depois da verificação → a aprovação cai.
- O carimbo gravado em `projetos/<slug>/.tmp/verify.ok` é **assinado** (HMAC-SHA256 do slug + digital, `scripts/carimbo.py`).
  A chave fica em `~/.config/openclaw/verify.key` (pasta 0700, arquivo 0600; `OPENCLAW_VERIFY_KEY` troca o caminho), é criada
  na primeira verificação e nunca na conferência. Gravar só o hash (o que `--fingerprint` imprime) não vale mais; chave
  ausente, com permissão aberta ou que seja atalho recusa tudo (falha fechada). Perdeu a chave: verifique de novo.
- **Limite conhecido:** o build executa código do projeto (como qualquer `npm run build`). Os agentes ainda não rodam
  em contêiner isolado.

## Preview público

`preview_tunnel.sh` publica **somente `dist/`** por um servidor estático próprio (`static_server.py`: somente leitura,
checagem de `Host`, sem seguir links simbólicos), por um túnel Cloudflare efêmero. Estado e PIDs ficam fora do repositório;
`stop` encerra o túnel e o servidor. O túnel real depende do `cloudflared` e **não** é coberto por teste automático.

## Registro e RAG locais

`vault_log.py` grava o formato por conta própria; o Ollama só resume. Texto salvo passa por uma máscara (chaves,
telefones, IPs internos). O RAG usa só modelos locais e não lê `.env`.

## API do Control Center

Somente leitura, escuta só em `127.0.0.1`, valida `Host`/`Origin`/`Sec-Fetch-Site`, nunca envia CORS, chama só 3 comandos
exatos sem shell e com ambiente mínimo, fala só com o Ollama configurado e o gateway local, lê só o fim de 4 logs
permitidos e **mascara toda resposta** (chaves, tokens, cookies, senhas, JWT, chaves privadas, telefones, IPs).
Um teste confere os `imports` de cada módulo. Detalhes: [CONTROL-CENTER.md](CONTROL-CENTER.md).

## Antes de publicar uma cópia sua

`scripts/exportar_publico.py` monta uma cópia sem dados pessoais e **recusa** terminar se sobrar algum
(telefone, usuário, caminhos, e-mails, IP do Ollama). Mesmo assim, rode um scanner de segredos (por exemplo `gitleaks`)
e revise o que será publicado.

## Limitações conhecidas (backlog)

- Agentes não rodam isolados (contêiner/usuário separado).
- A aprovação ainda pode ser forjada por quem tem acesso de escrita ao workspace (não há assinatura criptográfica).
  Na prática, isso inclui qualquer agente que tenha a ferramenta de execução: ele pode chamar `gate.sh`. "Aplicado por
  script" quer dizer que a aprovação é um estado gravado, não que o script prove quem aprovou.
- O carimbo da verificação é assinado, mas a chave fica no mesmo usuário do Linux dos agentes: um agente com `exec` ou
  com leitura livre de `~/.config` consegue ler a chave e assinar. A assinatura só protege contra agentes que não têm
  `exec` nem esse acesso (negue-os na política de ferramentas). Para fechar o limite, a chave precisa pertencer a outro
  usuário (por exemplo `openclaw-verify`), com `sudo` restrito a `scripts/carimbo.py`, e o portão só deve abrir a partir
  do evento do canal do operador. Isso ainda não vem pronto.
- API: cache sem expulsão, brecha de tempo (TOCTOU) em pastas intermediárias, processos netos não encerrados no timeout,
  dono do arquivo não testado (exige root).
- A máscara cobre os formatos conhecidos; formatos novos de chave podem passar. Trate os logs como sensíveis.

> O isolamento do `researcher` (pasta `researcher-sandbox/`, só a ferramenta `web_fetch`) é uma configuração do `openclaw.json`
> real; o `openclaw.example.json` traz o perfil padrão, com `exec` negado ao `researcher` (que lê páginas da web, ou
> seja, texto não confiável). Aplique o isolamento completo ao montar o seu.

## Reportar um problema

Abra uma *issue* privada de segurança no GitHub (Security → Report a vulnerability) em vez de uma pública.
