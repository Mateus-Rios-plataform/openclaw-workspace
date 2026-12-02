---
name: grounded-rag-synthesizer
description: Compila relatórios técnicos com citações inline verificáveis em 00-Inbox-Bruta/.
allowed-roles:
  - researcher
---

# grounded-rag-synthesizer

## Papel Autorizado
- `researcher`

## Diretriz Operacional
Compila relatórios técnicos com citações inline verificáveis em 00-Inbox-Bruta/.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `researcher`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
