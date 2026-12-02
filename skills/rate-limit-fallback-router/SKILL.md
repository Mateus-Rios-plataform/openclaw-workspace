---
name: rate-limit-fallback-router
description: Monitora erros HTTP 429 nas APIs e redireciona carga para rotas secundárias.
allowed-roles:
  - orchestrator
---

# rate-limit-fallback-router

## Papel Autorizado
- `orchestrator`

## Diretriz Operacional
Monitora erros HTTP 429 nas APIs e redireciona carga para rotas secundárias.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `orchestrator`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
