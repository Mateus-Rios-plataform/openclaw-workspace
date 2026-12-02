---
name: contract-test-writer
description: Gera testes de contrato para validar schemas JSON/OpenAPI entre frontend e backend.
allowed-roles:
  - tdd-tester
---

# contract-test-writer

## Papel Autorizado
- `tdd-tester`

## Diretriz Operacional
Gera testes de contrato para validar schemas JSON/OpenAPI entre frontend e backend.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `tdd-tester`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
