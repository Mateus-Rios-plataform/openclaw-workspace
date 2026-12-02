---
name: sandbox-build-verifier
description: Roda npm run build, tsc, eslint e ruff validando ausência de erros de compilação.
allowed-roles:
  - cli-runner
---

# sandbox-build-verifier

## Papel Autorizado
- `cli-runner`

## Diretriz Operacional
Roda npm run build, tsc, eslint e ruff validando ausência de erros de compilação.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `cli-runner`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
