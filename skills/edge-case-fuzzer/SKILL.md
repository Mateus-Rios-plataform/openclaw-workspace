---
name: edge-case-fuzzer
description: Gera testes de condições limites, entradas nulas, injeções maliciosas e falhas de rede.
allowed-roles:
  - tdd-tester
---

# edge-case-fuzzer

## Papel Autorizado
- `tdd-tester`

## Diretriz Operacional
Gera testes de condições limites, entradas nulas, injeções maliciosas e falhas de rede.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `tdd-tester`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
