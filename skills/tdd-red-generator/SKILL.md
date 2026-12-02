---
name: tdd-red-generator
description: Cria testes automatizados a partir do 01-SPEC.md aprovado garantindo falha inicial (Fase Red).
allowed-roles:
  - tdd-tester
---

# tdd-red-generator

## Papel Autorizado
- `tdd-tester`

## Diretriz Operacional
Cria testes automatizados a partir do 01-SPEC.md aprovado garantindo falha inicial (Fase Red).

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `tdd-tester`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
