---
name: preview-deployer
description: Expõe o servidor local do projeto via túnel efêmero Cloudflare (trycloudflare.com) e envia a URL HTTPS e os prints ao WhatsApp do usuário para aprovação visual.
allowed-roles:
  - cli-runner
---

# Preview Deployer (Cloudflare Tunnel)

O `cli-runner` tem permissão de executar `cloudflared` via o script oficial. Não rode `cloudflared` manualmente.

## Pré-requisitos
- `01-SPEC.md` com `status: aprovado` (o script recusa se não estiver).
- Prints gerados antes em `projetos/<slug>/.tmp/preview.png` (desktop) e `projetos/<slug>/.tmp/mobile.png` (mobile) via `headless-screenshot-capture`.

## Iniciar
```bash
<WORKSPACE_DIR>/scripts/preview_tunnel.sh start "<slug>"
```
O script **não aceita porta nem comando**. Ele publica apenas o build estático do projeto (`dist/`, `public/` ou `src/`) por um servidor próprio, confirma que a URL pública responde e envia ao WhatsApp a URL, os prints e a instrução `#aprovar-ui <slug>`. Rode antes o `verify_frontend.sh`, que gera o build e os prints.

## Encerrar
Quando o usuário enviar `#encerrar-preview <slug>`, ou após `#aprovar-ui <slug>`:
```bash
<WORKSPACE_DIR>/scripts/preview_tunnel.sh stop "<slug>"
```
