#!/usr/bin/env bash
# Script para iniciar o gateway do OpenClaw de forma confiável
set -e

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Carrega NVM
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

echo "[$(date)] Iniciando OpenClaw gateway..."
echo "OpenClaw: $(which openclaw 2>/dev/null || echo 'NOT FOUND')"
echo "Node: $(node --version 2>/dev/null || echo 'NOT FOUND')"

# Mata instâncias antigas
pkill -f '^openclaw-gateway' 2>/dev/null && echo "Matou instância antiga" || true
sleep 1

# Inicia gateway
nohup openclaw gateway run >> /tmp/openclaw_gw.log 2>&1 &
GW_PID=$!
echo $GW_PID > /tmp/openclaw_gw.pid
echo "[$(date)] Gateway PID: $GW_PID"

sleep 6
if kill -0 $GW_PID 2>/dev/null; then
    echo "[$(date)] GATEWAY RUNNING OK (PID $GW_PID)"
    tail -10 /tmp/openclaw_gw.log
else
    echo "[$(date)] GATEWAY DIED - log:"
    cat /tmp/openclaw_gw.log
fi
