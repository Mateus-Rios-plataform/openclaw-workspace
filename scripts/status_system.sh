#!/usr/bin/env bash
set -euo pipefail

WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$WORKSPACE/scripts/env.sh"

echo "============================================================"
echo "🔍 DIAGNÓSTICO DO ECOSSISTEMA OPENCLAW & OBSIDIAN"
echo "============================================================"

# 1. Ollama
echo -n "[1] Ollama Local (RTX 5070): "
if curl -s -m 2 "${OLLAMA_BASE_URL}/api/tags" >/dev/null 2>&1; then
  echo "🟢 ONLINE (${OLLAMA_BASE_URL})"
else
  echo "🔴 OFFLINE"
fi

# 2. Vault Watcher
echo -n "[2] Vault Watcher (Obsidian Sync): "
if pgrep -f "vault_watcher.py" >/dev/null 2>&1; then
  echo "🟢 ATIVO (PID: $(pgrep -f vault_watcher.py | head -n 1))"
else
  echo "🔴 PARADO"
fi

# 3. OpenClaw Gateway
echo -n "[3] OpenClaw Gateway: "
if openclaw gateway status 2>/dev/null | grep -q "Listening:"; then
  echo "🟢 ONLINE (127.0.0.1:18789)"
else
  echo "🔴 PARADO"
fi

# 4. WhatsApp Channel
echo -n "[4] Canal WhatsApp: "
if openclaw status --deep 2>/dev/null | grep -i "WhatsApp" | grep -q "OK"; then
  echo "🟢 CONECTADO (<WHATSAPP_OPERADOR>)"
else
  echo "🟡 VERIFICANDO OU DESCONECTADO"
fi

echo "============================================================"
