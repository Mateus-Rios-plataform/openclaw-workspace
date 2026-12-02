#!/usr/bin/env bash
# Uso: vault_log_bg.sh <projeto> <sessao|decisao> <titulo> <detalhes>
# Dispara o registro sem esperar o Ollama. Erros vão para logs/vault_log.log.
source "$(dirname "$0")/env.sh"
mkdir -p "$WORKSPACE/logs"
setsid -f "$WORKSPACE/.venv/bin/python3" "$WORKSPACE/scripts/vault_log.py" \
  --projeto "$1" --tipo "$2" --titulo "$3" --detalhes "$4" \
  >> "$WORKSPACE/logs/vault_log.log" 2>&1 < /dev/null || true
