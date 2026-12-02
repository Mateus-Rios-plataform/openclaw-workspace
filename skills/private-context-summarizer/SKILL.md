---
name: private-context-summarizer
description: Gera resumos sanitizados (sem chaves/PII) de notas privadas para consumo pelos agentes cloud.
allowed-roles:
  - vault-local
---

# private-context-summarizer

## Papel Autorizado
- `vault-local`

## Diretriz Operacional
Gera resumos sanitizados (sem chaves/PII) de notas privadas para consumo pelos agentes cloud.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `vault-local`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
