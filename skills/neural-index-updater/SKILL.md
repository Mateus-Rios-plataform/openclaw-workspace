---
name: neural-index-updater
description: Reindexa _INDEX_NEURAL.md sempre que novas notas ou projetos são adicionados ao Vault.
allowed-roles:
  - vault-local
---

# neural-index-updater

## Papel Autorizado
- `vault-local`

## Diretriz Operacional
Reindexa _INDEX_NEURAL.md sempre que novas notas ou projetos são adicionados ao Vault.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `vault-local`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
