---
name: ui-bug-reporter
description: Compila diagnóstico visual acionável em 03-UI-Review.md para correção pelo agente coder.
allowed-roles:
  - ui-vision
---

# ui-bug-reporter

## Papel Autorizado
- `ui-vision`

## Diretriz Operacional
Compila diagnóstico visual acionável em 03-UI-Review.md para correção pelo agente coder.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `ui-vision`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
