---
name: sincronizar-vault
description: Registra no vault do Obsidian o que foi feito neste workspace OpenClaw (WSL). Use ao concluir uma etapa, ao alterar código, scripts ou configuração, ao tomar uma decisão, ou quando o operador pedir para salvar no vault.
---
# Sincronizar vault (OpenClaw, WSL)

Vault: `~/openclaw-workspace/vault/` · um projeto por pasta em `02-Projetos-Ativos/<pasta>/`.
Mudanças de infraestrutura do OpenClaw usam a pasta `openclaw-workspace`.

## Passos
1. Identifique o projeto (nome exato da pasta em `02-Projetos-Ativos/`).
2. Registre a sessão. Um registro por etapa concluída:
   ```bash
   ~/openclaw-workspace/.venv/bin/python3 ~/openclaw-workspace/scripts/vault_log.py \
     --projeto "<pasta>" --tipo sessao --titulo "<resumo em uma linha>" --detalhes - <<'EOF'
   - O que mudou: ...
   - Como foi verificado: ...
   - Pendências: ...
   EOF
   ```
3. Houve decisão (escolha entre alternativas, mudança de arquitetura, regra nova)? Registre também com `--tipo decisao`, informando contexto, decisão, alternativas e consequências.
4. Se a mudança alterou a arquitetura ou um módulo que já tem nota, atualize só o trecho necessário dessa nota.
5. Rode `~/openclaw-workspace/.venv/bin/python3 ~/openclaw-workspace/scripts/indice_neural.py` quando criar nota técnica nova.
6. Diga em uma linha o que foi gravado.

## Regras
- Só fatos verificados. Diga o que não foi testado.
- Nunca grave senhas, tokens, chaves, IPs internos ou dados pessoais. A limpeza do script é uma rede de segurança, não uma permissão.
- Nunca abra `99-Cofre-Privado/`.
- Não altere o campo `status:` de planos ou specs; aprovação é do operador.
- Não leia o conteúdo do RAG: a leitura de contexto do vault em lote é do Ollama local.
