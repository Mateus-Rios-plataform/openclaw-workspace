---
name: book-manual-distiller
description: Sintetiza capítulos de livros e manuais técnicos em PDF/Markdown fornecidos pelo usuário.
allowed-roles:
  - researcher
---

# book-manual-distiller

## Papel Autorizado
- `researcher`

## Diretriz Operacional
Sintetiza capítulos de livros e manuais técnicos em PDF/Markdown fornecidos pelo usuário.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `researcher`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
