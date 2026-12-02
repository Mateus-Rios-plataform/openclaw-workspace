---
name: headless-screenshot-capture
description: Captura screenshots desktop (1280x800) e mobile (390x844) via Playwright headless, salvando em projetos/<slug>/.tmp/.
allowed-roles:
  - cli-runner
---

# headless-screenshot-capture

## Saídas obrigatórias
- `projetos/<slug>/.tmp/preview.png` — desktop 1280x800
- `projetos/<slug>/.tmp/mobile.png` — mobile 390x844

## Como
Com o servidor local rodando na porta do projeto:
```bash
cd projetos/<slug> && npx --yes playwright screenshot --viewport-size=1280,800 http://127.0.0.1:<porta> .tmp/preview.png
cd projetos/<slug> && npx --yes playwright screenshot --viewport-size=390,844 http://127.0.0.1:<porta> .tmp/mobile.png
```
(Se o Chromium do Playwright não estiver instalado: `npx playwright install chromium`.)

## Regras
- Só capture projetos com `01-SPEC.md` em `status: aprovado`.
- Depois das capturas: acione `ui-vision` e só então `preview-deployer`, que envia os prints ao WhatsApp.
