---
name: vault-case-matcher
description: Busca semanticamente projetos passados no Vault/LanceDB para reaproveitar padrões validados.
allowed-roles:
  - architect
---

# vault-case-matcher

## Papel Autorizado
- `architect`

## Diretriz Operacional
Busca semanticamente projetos passados no Vault/LanceDB para reaproveitar padrões validados.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `architect`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
