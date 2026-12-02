---
name: test-suite-runner
description: Executa pytest/vitest e resume resultados em JSON estruturado no 02-TDD-Status.md.
allowed-roles:
  - cli-runner
---

# test-suite-runner

## Papel Autorizado
- `cli-runner`

## Diretriz Operacional
Executa pytest/vitest e resume resultados em JSON estruturado no 02-TDD-Status.md.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `cli-runner`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
