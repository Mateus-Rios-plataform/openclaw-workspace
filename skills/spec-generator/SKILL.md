---
name: spec-generator
description: Constrói 01-SPEC.md completa com diagramas Mermaid, schemas de dados, endpoints e RNFs.
allowed-roles:
  - architect
---

# spec-generator

## Papel Autorizado
- `architect`

## Diretriz Operacional
Constrói 01-SPEC.md completa com diagramas Mermaid, schemas de dados, endpoints e RNFs.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `architect`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
