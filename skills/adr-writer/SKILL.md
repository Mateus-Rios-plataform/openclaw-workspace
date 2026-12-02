---
name: adr-writer
description: Registra decisões arquiteturais críticas no formato MADR em 03-Base-Conhecimento/01-Conceitos-e-Padroes/ADRs/.
allowed-roles:
  - architect
---

# adr-writer

## Papel Autorizado
- `architect`

## Diretriz Operacional
Registra decisões arquiteturais críticas no formato MADR em 03-Base-Conhecimento/01-Conceitos-e-Padroes/ADRs/.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `architect`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
