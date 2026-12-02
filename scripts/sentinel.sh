#!/usr/bin/env bash
# Sentinela: substitui o antigo mentor-local. Não é LLM: é um monitor leve que avisa
# no WhatsApp quando Ollama e/ou OpenClaw Gateway ficam ONLINE (e quando caem).
# Uso: sentinel.sh run [intervalo_s]  |  sentinel.sh once  |  sentinel.sh stop
set -uo pipefail
source "$(dirname "$0")/env.sh"
STATE_DIR="$WORKSPACE/.tmp"; mkdir -p "$STATE_DIR"
PIDFILE="$STATE_DIR/sentinel.pid"
ollama_up()  { curl -s -m 3 "${OLLAMA_BASE_URL}/api/tags" >/dev/null 2>&1; }
gateway_up() { curl -s -m 3 -o /dev/null "http://127.0.0.1:18789/" 2>/dev/null; }
whatsapp_up(){ openclaw channels status 2>/dev/null | grep -i whatsapp | grep -qiE "connected|linked|running|ok"; }

check_once() {
  local svc="$1" fn="$2" label="$3" f="$STATE_DIR/sentinel.$1" prev now
  prev=$(cat "$f" 2>/dev/null || echo unknown)
  if $fn; then now=up; else now=down; fi
  if [[ "$now" != "$prev" ]]; then
    if [[ "$now" == up ]]; then
      if [[ "$svc" == gateway ]]; then sleep 8; fi   # espera o canal WhatsApp conectar
      # só grava o estado se a mensagem saiu; senão tenta de novo no próximo ciclo
      if "$WORKSPACE/scripts/notify.sh" "🟢 *${label}* está ONLINE ($(date +%H:%M))"; then echo up > "$f"
      else echo "[$(date -Is)] falha ao notificar $svc; nova tentativa no próximo ciclo" >&2; fi
    else
      echo down > "$f"
      if [[ "$prev" == up ]]; then
      # Só dá para avisar de queda do Ollama se o gateway estiver de pé
      [[ "$svc" == ollama ]] && gateway_up && "$WORKSPACE/scripts/notify.sh" "🔴 *${label}* ficou OFFLINE ($(date +%H:%M))"
      fi
    fi
  fi
}
cycle() {
  check_once ollama  ollama_up  "Ollama (RTX 5070 local)"
  check_once gateway gateway_up "OpenClaw Gateway + WhatsApp"
}
case "${1:-run}" in
  once) cycle ;;
  stop) # o arquivo de PID fica numa pasta que os agentes escrevem: só encerra se for MESMO o sentinela
        # (PID numérico > 1 e linha de comando "sentinel.sh run"); nunca 0, 1, negativo ou texto
        if [[ -f "$PIDFILE" && ! -L "$PIDFILE" ]]; then
          p="$(head -c 20 "$PIDFILE" | tr -d "[:space:]")"
          if [[ "$p" =~ ^[0-9]{1,9}$ ]] && (( p > 1 )) && [[ -r "/proc/$p/cmdline" ]] \
             && tr "\0" " " < "/proc/$p/cmdline" | grep -qE "sentinel\.sh run"; then
            kill "$p" 2>/dev/null
          fi
        fi
        rm -f "$PIDFILE" ;;
  run)
    echo $$ > "$PIDFILE"; trap 'rm -f "$PIDFILE"' EXIT
    INTERVAL="${2:-30}"
    while true; do cycle; sleep "$INTERVAL"; done ;;
esac
