---
name: subagent-dispatcher
description: Dispara sessões paralelas ou sequenciais para agentes especialistas via sessions_spawn.
allowed-roles:
  - orchestrator
---

# subagent-dispatcher

## Papel Autorizado
- `orchestrator`

## Diretriz Operacional
Dispara sessões paralelas ou sequenciais para agentes especialistas via sessions_spawn.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `orchestrator`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
