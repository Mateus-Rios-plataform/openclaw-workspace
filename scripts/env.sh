#!/usr/bin/env bash
# Ambiente comum a todos os scripts do workspace (source este arquivo).
export WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
export PATH="$HOME/.local/bin:$PATH"
export OPENCLAW_HOME="$WORKSPACE"
export OPENCLAW_CONFIG="$WORKSPACE/openclaw.json"
export OPENCLAW_CONFIG_PATH="$WORKSPACE/openclaw.json"
export OPENCLAW_STATE_DIR="$WORKSPACE"
# endereços desta máquina ficam fora do Git (config/local.env); variável já definida tem prioridade
if [[ -z "${OLLAMA_BASE_URL:-}" && -f "$WORKSPACE/config/local.env" ]]; then
  OLLAMA_BASE_URL="$(sed -n 's/^OLLAMA_BASE_URL=//p' "$WORKSPACE/config/local.env" | tail -1)"
fi
export OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://127.0.0.1:11434}"
if [[ -z "${WHATSAPP_TARGET:-}" && -f "$WORKSPACE/config/local.env" ]]; then
  WHATSAPP_TARGET="$(sed -n 's/^WHATSAPP_TARGET=//p' "$WORKSPACE/config/local.env" | tail -1)"
fi
export WHATSAPP_TARGET="${WHATSAPP_TARGET:-}"   # defina em config/local.env (nunca no Git)
export VAULT_PROJ="$WORKSPACE/vault/02-Projetos-Ativos"
