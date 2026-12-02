#!/usr/bin/env bash
set -euo pipefail

WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOGS_DIR="${WORKSPACE}/logs"
TMP_DIR="${WORKSPACE}/.tmp"
mkdir -p "$LOGS_DIR" "$TMP_DIR"
source "${WORKSPACE}/scripts/env.sh"

echo "============================================================"
echo "🚀 INICIANDO ECOSSISTEMA OPENCLAW & OBSIDIAN RAG HÍBRIDO"
echo "============================================================"

# 1. Verificar Ollama no Windows
echo -n "1. Verificando Ollama Local (RTX 5070)... "
if curl -s -m 3 "${OLLAMA_BASE_URL}/api/tags" >/dev/null 2>&1; then
  echo "✅ OK (Respondendo em ${OLLAMA_BASE_URL})"
else
  echo "⚠️ ATENÇÃO: Ollama não respondeu em ${OLLAMA_BASE_URL}."
  echo "   Certifique-se de que o aplicativo Ollama está aberto no Windows."
fi

# 2. Iniciar Vault Watcher (LanceDB RAG & Specs)
echo -n "2. Verificando Vault Watcher (Obsidian Sync)... "
if pgrep -f "vault_watcher.py" >/dev/null 2>&1; then
  echo "✅ Já em execução."
else
  nohup "${WORKSPACE}/.venv/bin/python3" "${WORKSPACE}/scripts/vault_watcher.py" > "${LOGS_DIR}/vault_watcher.log" 2>&1 &
  sleep 1
  if pgrep -f "vault_watcher.py" >/dev/null 2>&1; then
    echo "✅ Iniciado com sucesso (PID: $(pgrep -f vault_watcher.py))."
  else
    echo "❌ Falha ao iniciar vault_watcher. Verifique ${LOGS_DIR}/vault_watcher.log."
  fi
fi

# 3. Iniciar OpenClaw Gateway (WhatsApp & Orquestrador)
echo -n "3. Verificando OpenClaw Gateway... "
if openclaw gateway status 2>/dev/null | grep -q "Listening:"; then
  echo "✅ Já está online e escutando."
else
  pkill -f '^openclaw-gateway' 2>/dev/null || true
  nohup openclaw gateway run > "${LOGS_DIR}/openclaw-gateway.log" 2>&1 &
  echo -n "iniciando gateway..."
  for i in {1..15}; do
    sleep 1
    if openclaw gateway status 2>/dev/null | grep -q "Listening:"; then
      echo " ✅ Online!"
      break
    fi
    echo -n "."
  done
fi

# 4. Sentinela (substitui o mentor-local): avisa no WhatsApp quando Ollama/Gateway ficam online
echo -n "4. Verificando Sentinela (avisos WhatsApp)... "
if [[ -f "$WORKSPACE/.tmp/sentinel.pid" ]] && kill -0 "$(cat "$WORKSPACE/.tmp/sentinel.pid")" 2>/dev/null; then
  echo "✅ Já em execução."
else
  nohup "${WORKSPACE}/scripts/sentinel.sh" run 30 > "${LOGS_DIR}/sentinel.log" 2>&1 &
  echo "✅ Iniciada (PID: $!)."
fi

echo ""
echo "============================================================"
echo "📊 STATUS GERAL DOS SERVIÇOS"
echo "============================================================"
openclaw gateway status | grep -E "Config|Gateway:|Listening:|Dashboard:" || true
echo "------------------------------------------------------------"
openclaw status --deep | grep -A 2 -i "WhatsApp" || true
echo "============================================================"
echo "✅ Sistema pronto! Envie comandos pelo WhatsApp (<WHATSAPP_OPERADOR>)."
