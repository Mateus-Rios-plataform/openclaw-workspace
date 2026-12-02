---
name: secret-env-injector
description: Lê credenciais de 99-Cofre-Privado/ e injeta em memória nos subprocessos sem expor em logs.
allowed-roles:
  - vault-local
---

# secret-env-injector

## Papel Autorizado
- `vault-local`

## Diretriz Operacional
Lê credenciais de 99-Cofre-Privado/ e injeta em memória nos subprocessos sem expor em logs.

## Regras de Segurança e Vault
- Respeitar estritamente os limites de leitura e escrita definidos para `vault-local`.
- Nunca criar `[[wikilinks]]` inexistentes sem validar previamente em `_INDEX_NEURAL.md`.
- Não prosseguir com implementação se `01-SPEC.md` não estiver com `status: aprovado`.
