---
name: post-project-case-extractor
description: Extrai lições aprendidas e soluções validadas enviando nota para 00-Inbox-Bruta/.
allowed-roles:
  - docs-writer
---

# post-project-case-extractor

## Papel Autorizado
- `docs-writer`

## Diretriz Operacional
Extrai lições aprendidas e soluções validadas enviando nota para 00-Inbox-Bruta/.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `docs-writer`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
