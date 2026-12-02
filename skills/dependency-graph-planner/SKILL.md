---
name: dependency-graph-planner
description: Mapeia acoplamento entre módulos e constrói grafo de dependências do sistema.
allowed-roles:
  - architect
---

# dependency-graph-planner

## Papel Autorizado
- `architect`

## Diretriz Operacional
Mapeia acoplamento entre módulos e constrói grafo de dependências do sistema.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `architect`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
