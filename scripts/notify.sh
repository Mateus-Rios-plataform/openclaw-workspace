#!/usr/bin/env bash
# Uso: notify.sh "mensagem" [caminho-de-imagem ...]
# Envia mensagem (e opcionalmente prints) ao WhatsApp do operador.
set -uo pipefail
source "$(dirname "$0")/env.sh"
MSG="${1:-}"; shift || true
[[ -z "$MSG" ]] && { echo "Uso: $0 \"mensagem\" [imagem...]"; exit 2; }
ARGS=(--channel whatsapp --target "$WHATSAPP_TARGET")
send() { timeout 45 openclaw message send "${ARGS[@]}" "$@" >>"$WORKSPACE/logs/notify.log" 2>&1; }
if [[ $# -eq 0 ]]; then send -m "$MSG"; exit $?; fi
first=1; rc=0
for img in "$@"; do
  [[ -f "$img" ]] || continue
  if [[ $first -eq 1 ]]; then send -m "$MSG" --media "$img" || rc=1; first=0
  else send -m "🖼️ $(basename "$img")" --media "$img" || rc=1; fi
done
if [[ $first -eq 1 ]]; then send -m "$MSG"; exit $?; fi  # nenhuma imagem existia: envia só o texto
exit $rc
