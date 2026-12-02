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

# Estado (PID e log) numa pasta privada do usuário; /tmp é previsível e gravável por qualquer processo
ESTADO_GW="${XDG_STATE_HOME:-$HOME/.local/state}/openclaw/gateway"
mkdir -p -m 700 "$ESTADO_GW"
[[ -d "$ESTADO_GW" && ! -L "$ESTADO_GW" && -O "$ESTADO_GW" ]] || { echo "pasta de estado inválida: $ESTADO_GW"; exit 1; }
chmod 700 "$ESTADO_GW"

# Inicia gateway
(umask 077; nohup openclaw gateway run >> "$ESTADO_GW/gateway.log" 2>&1 &
 echo $! > "$ESTADO_GW/gateway.pid")
GW_PID="$(cat "$ESTADO_GW/gateway.pid")"
echo "[$(date)] Gateway PID: $GW_PID"

sleep 6
if kill -0 $GW_PID 2>/dev/null; then
    echo "[$(date)] GATEWAY RUNNING OK (PID $GW_PID)"
    tail -10 "$ESTADO_GW/gateway.log"
else
    echo "[$(date)] GATEWAY DIED - log:"
    cat "$ESTADO_GW/gateway.log"
fi
