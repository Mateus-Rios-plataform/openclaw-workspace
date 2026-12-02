---
name: visual-diff-auditor
description: Compara .tmp/preview.png com os requisitos visuais da 01-SPEC.md apontando divergências.
allowed-roles:
  - ui-vision
---

# visual-diff-auditor

## Papel Autorizado
- `ui-vision`

## Diretriz Operacional
Compara .tmp/preview.png com os requisitos visuais da 01-SPEC.md apontando divergências.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `ui-vision`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
