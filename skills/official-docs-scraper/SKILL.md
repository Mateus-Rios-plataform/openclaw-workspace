---
name: official-docs-scraper
description: Coleta e estrutura documentações oficiais e changelogs recentes em Markdown.
allowed-roles:
  - researcher
---

# official-docs-scraper

## Papel Autorizado
- `researcher`

## Diretriz Operacional
Coleta e estrutura documentações oficiais e changelogs recentes em Markdown.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `researcher`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
