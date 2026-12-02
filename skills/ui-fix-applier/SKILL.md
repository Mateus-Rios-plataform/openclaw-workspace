---
name: ui-fix-applier
description: Consome relatórios de 03-UI-Review.md e aplica correções pontuais de CSS/JSX.
allowed-roles:
  - coder
---

# ui-fix-applier

## Papel Autorizado
- `coder`

## Diretriz Operacional
Consome relatórios de 03-UI-Review.md e aplica correções pontuais de CSS/JSX.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `coder`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
