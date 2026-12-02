---
name: readme-architect
description: Atualiza README.md do projeto com instalação, arquitetura, dependências e uso.
allowed-roles:
  - docs-writer
---

# readme-architect

## Papel Autorizado
- `docs-writer`

## Diretriz Operacional
Atualiza README.md do projeto com instalação, arquitetura, dependências e uso.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `docs-writer`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
