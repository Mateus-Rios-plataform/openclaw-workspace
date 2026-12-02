---
name: mock-fixture-builder
description: Constrói fixtures, mocks e stubs isolados sem depender de serviços externos ou chaves reais.
allowed-roles:
  - tdd-tester
---

# mock-fixture-builder

## Papel Autorizado
- `tdd-tester`

## Diretriz Operacional
Constrói fixtures, mocks e stubs isolados sem depender de serviços externos ou chaves reais.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `tdd-tester`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
