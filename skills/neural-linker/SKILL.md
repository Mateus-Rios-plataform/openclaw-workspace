---
name: neural-linker
description: Valida e insere [[wikilinks]] existentes com base no _INDEX_NEURAL.md sem criar links quebrados.
allowed-roles:
  - vault-local
---

# neural-linker

## Papel Autorizado
- `vault-local`

## Diretriz Operacional
Valida e insere [[wikilinks]] existentes com base no _INDEX_NEURAL.md sem criar links quebrados.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `vault-local`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
