---
name: git-atomic-committer
description: Verifica git status/diff e executa commits atômicos no padrão Conventional Commits.
allowed-roles:
  - cli-runner
---

# git-atomic-committer

## Papel Autorizado
- `cli-runner`

## Diretriz Operacional
Verifica git status/diff e executa commits atômicos no padrão Conventional Commits.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `cli-runner`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
