---
name: task-decomposer
description: Decompõe solicitações complexas em tarefas atômicas e ordenadas em DAG no 01-SPEC.md.
allowed-roles:
  - orchestrator
---

# task-decomposer

## Papel Autorizado
- `orchestrator`

## Diretriz Operacional
Decompõe solicitações complexas em tarefas atômicas e ordenadas em DAG no 01-SPEC.md.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `orchestrator`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
