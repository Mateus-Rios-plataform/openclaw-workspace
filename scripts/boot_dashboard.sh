#!/usr/bin/env bash
# Chamado no logon do Windows. Sobe o ecossistema e mantém o painel no ar em http://localhost:5173.
# Fica em primeiro plano de propósito: enquanto ele roda, o WSL não é desligado.
source "$(dirname "$0")/env.sh"
PROJ="$WORKSPACE/projetos/openclaw-control-center"
LOG="$WORKSPACE/logs/boot.log"; mkdir -p "$WORKSPACE/logs"
exec 9>"/tmp/openclaw-boot.lock"; flock -n 9 || { echo "$(date -Is) já há um boot em execução" >>"$LOG"; exit 0; }
log() { echo "$(date -Is) $*" >>"$LOG"; }
log "boot iniciado"
# o disco do Windows (projetos/) pode demorar a montar
for _ in $(seq 1 60); do [[ -d "$PROJ" ]] && break; sleep 2; done
( timeout 300 "$WORKSPACE/scripts/start_system.sh" >>"$LOG" 2>&1 9>&- ) || log "start_system terminou com erro (veja acima)"
# O boot NÃO constrói nem executa nada do projeto: só entrega os arquivos estáticos já prontos em dist/.
# Depois de mudar o código, rode scripts/verify_frontend.sh (é ele que gera o build).
while true; do
  if ! curl -s -m 3 -o /dev/null http://127.0.0.1:5173/; then
    if [[ -f "$PROJ/dist/index.html" && "$(realpath "$PROJ/dist")" == "$(realpath "$PROJ")"/* ]]; then
      log "subindo o painel"
      python3 -I "$WORKSPACE/scripts/static_server.py" --root "$PROJ/dist" --port 5173 --local-hosts >>"$LOG" 2>&1 9>&-
      log "painel parou; nova tentativa em 15 s"
    else
      log "sem build em dist/; rode scripts/verify_frontend.sh openclaw-control-center"
      sleep 45
    fi
  fi
  sleep 15
done
