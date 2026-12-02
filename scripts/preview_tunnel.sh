#!/usr/bin/env bash
# Uso: preview_tunnel.sh <start|stop> <slug>
# Publica SOMENTE o build estático do projeto, por um servidor que este script inicia numa porta própria.
# Não aceita porta nem comando. Porta, PIDs e logs ficam numa pasta privada FORA do projeto:
# nada gravado em projetos/<slug>/ decide o que é publicado ou encerrado.
set -euo pipefail
source "$(dirname "$0")/env.sh"

ACTION="${1:-}"; SLUG="${2:-}"
[[ $# -eq 2 && ( "$ACTION" == "start" || "$ACTION" == "stop" ) ]] \
  || { echo "Uso: $0 <start|stop> <slug>   (porta e comando não são aceitos)"; exit 2; }
[[ "$SLUG" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "slug inválido"; exit 2; }

PROJ_DIR="$WORKSPACE/projetos/${SLUG}"
STATE="$HOME/.local/state/openclaw/preview/${SLUG}"
CLOUDFLARED="$HOME/.local/bin/cloudflared"
# marcas que só os processos deste preview têm na linha de comando
MARCA_SERVIDOR="--port-file $STATE/server.port "
MARCA_TUNEL="--pidfile $STATE/cloudflared.pid "

umask 077
mkdir -p "$STATE"
[[ ! -L "$STATE" ]] || { echo "RECUSADO: a pasta de estado é um atalho" >&2; exit 1; }
chmod 700 "$STATE"
exec 8>"$STATE/lock"

e_nosso() { # $1 pid, $2 marca: número > 1 cuja linha de comando contém a marca
  [[ "$1" =~ ^[0-9]+$ ]] && (( 10#$1 > 1 )) && [[ -r "/proc/$1/cmdline" ]] || return 1
  [[ "$(tr '\0' ' ' < "/proc/$1/cmdline" 2>/dev/null)" == *"$2"* ]]
}

# Se um start está em andamento, o stop pede para ele parar (o próprio start limpa tudo ao sair)
if ! flock -n 8; then
  if [[ "$ACTION" == "stop" ]]; then
    avisado=""; limite=$((SECONDS + 600))
    until flock -w 1 8; do
      outro="$(head -c 20 "$STATE/start.pid" 2>/dev/null || true)"
      # cada start é avisado uma vez; se outro assumir a trava, ele também é avisado
      if [[ "$outro" != "$avisado" ]] && e_nosso "$outro" "preview_tunnel.sh start $SLUG "; then
        kill -TERM "$outro" 2>/dev/null && avisado="$outro"
      fi
      (( SECONDS < limite )) || { echo "não foi possível parar o preview de '$SLUG'" >&2; exit 1; }
    done
  else
    flock -w 150 8 || { echo "outro preview de '$SLUG' está em andamento" >&2; exit 1; }
  fi
fi

encerrar() { # $1 arquivo de PID, $2 marca
  local pid grupo
  [[ -f "$1" ]] || return 0
  pid="$(head -c 20 "$1")"
  if e_nosso "$pid" "$2"; then
    grupo="$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ' || true)"  # o processo pode sumir entre as checagens
    if [[ "$grupo" == "$pid" ]]; then kill -TERM -- "-$pid" 2>/dev/null || true; else kill -TERM "$pid" 2>/dev/null || true; fi
    for _ in 1 2 3 4 5 6; do e_nosso "$pid" "$2" || break; sleep 0.5; done
    if e_nosso "$pid" "$2"; then
      if [[ "$grupo" == "$pid" ]]; then kill -KILL -- "-$pid" 2>/dev/null || true; else kill -KILL "$pid" 2>/dev/null || true; fi
    fi
  fi
  rm -f "$1"
}

parar() {
  encerrar "$STATE/tunnel.pid" "$MARCA_TUNEL"
  encerrar "$STATE/server.pid" "$MARCA_SERVIDOR"
  rm -f "$STATE/server.port" "$STATE/preview.url" "$STATE/cloudflared.pid"
}

if [[ "$ACTION" == "stop" ]]; then parar; rm -f "$STATE/start.pid"; exit 0; fi

# Registro e limpeza armados ANTES de qualquer passo demorado, para o stop alcançar o start desde o início.
# Qualquer saída antes do sucesso encerra servidor e túnel: nada fica publicado sem aviso.
SUCESSO=0
IMGS=()
limpar_ao_sair() {
  trap '' INT TERM HUP  # um segundo sinal não pode interromper a limpeza
  [[ ${#IMGS[@]} -eq 0 ]] || rm -f -- "${IMGS[@]}"
  [[ $SUCESSO -eq 1 ]] || parar
  rm -f "$STATE/start.pid"
}
trap limpar_ao_sair EXIT
trap 'exit 130' INT TERM HUP
echo $$ > "$STATE/start.pid"
parar

# Portão 1: preview de front-end só depois de #aprovar <slug>
"$WORKSPACE/scripts/gate.sh" check "$SLUG" plano \
  || { echo "BLOQUEADO: 01-SPEC.md de '$SLUG' sem status: aprovado." >&2; exit 4; }
[[ -d "$PROJ_DIR" ]] || { echo "Projeto não existe: $PROJ_DIR" >&2; exit 1; }
# Sem verificação automática válida não há preview nem pedido de #aprovar-ui
"$WORKSPACE/scripts/verify_frontend.sh" "$SLUG" --check >&2 || exit 5

# Pasta publicada: o build (dist/) ou public/. Nunca a raiz do projeto. src/ só em site estático puro (sem
# package.json), onde a própria src/ é o site; em projeto com build ela é código-fonte e não vai para a internet.
ROOT=""
for d in dist public; do [[ -f "$PROJ_DIR/$d/index.html" ]] && { ROOT="$(realpath "$PROJ_DIR/$d")"; break; }; done
if [[ -z "$ROOT" && ! -e "$PROJ_DIR/package.json" && -f "$PROJ_DIR/src/index.html" ]]; then ROOT="$(realpath "$PROJ_DIR/src")"; fi
[[ -n "$ROOT" ]] || { echo "ERRO: sem dist/ ou public/ com index.html (src/ só vale em site estático sem package.json)" >&2; exit 1; }
[[ "$ROOT" == "$(realpath "$PROJ_DIR")"/* ]] || { echo "ERRO: a pasta a publicar aponta para fora do projeto" >&2; exit 1; }

# Qualquer saída antes do sucesso encerra servidor e túnel: nada fica publicado sem aviso

iniciar() { # $1 arquivo de PID, $2 log, resto: comando (vira líder do próprio grupo e não herda a trava)
  local pidfile="$1" log="$2" pedido=0; shift 2
  trap 'pedido=1' INT TERM HUP  # um sinal só é atendido depois que o PID estiver gravado: nada fica órfão
  rm -f "$pidfile"
  setsid -f bash -c 'echo $$ > "$1"; shift; exec "$@"' _ "$pidfile" "$@" > "$log" 2>&1 < /dev/null 8>&-
  for _ in $(seq 1 50); do [[ -s "$pidfile" ]] && break; sleep 0.1; done
  trap 'exit 130' INT TERM HUP
  (( pedido == 0 )) || exit 130
}
servidor_vivo() { e_nosso "$(cat "$STATE/server.pid" 2>/dev/null || true)" "$MARCA_SERVIDOR"; }
tunel_vivo() { e_nosso "$(cat "$STATE/tunnel.pid" 2>/dev/null || true)" "$MARCA_TUNEL"; }
exigir_vivos() {
  servidor_vivo && tunel_vivo || { echo "ERRO: o servidor ou o túnel caiu (veja os logs em $STATE)" >&2; exit 1; }
}

iniciar "$STATE/server.pid" "$STATE/server.log" \
  python3 -I "$WORKSPACE/scripts/static_server.py" --port-file "$STATE/server.port" --port 0 --root "$ROOT"
for _ in $(seq 1 30); do [[ -s "$STATE/server.port" ]] && break; sleep 0.5; done
PORT="$(cat "$STATE/server.port" 2>/dev/null || true)"
SPID="$(cat "$STATE/server.pid" 2>/dev/null || true)"
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "ERRO: o servidor do preview não subiu (veja $STATE/server.log)" >&2; exit 1; }
# a porta precisa pertencer ao processo que acabamos de iniciar
e_nosso "$SPID" "$MARCA_SERVIDOR" && ss -Hltnp "sport = :$PORT" | grep -qE "pid=$SPID," \
  || { echo "ERRO: a porta $PORT não pertence ao servidor deste preview" >&2; exit 1; }

iniciar "$STATE/tunnel.pid" "$STATE/tunnel.log" \
  "$CLOUDFLARED" tunnel --no-autoupdate --pidfile "$STATE/cloudflared.pid" --url "http://127.0.0.1:${PORT}"
PUBLIC_URL=""
for n in $(seq 1 30); do
  PUBLIC_URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$STATE/tunnel.log" \
    | grep -vxF 'https://api.trycloudflare.com' | head -n 1 || true)
  [[ -n "$PUBLIC_URL" ]] && break
  (( n > 4 )) && ! tunel_vivo && break
  sleep 1
done
[[ -n "$PUBLIC_URL" ]] || { echo "ERRO: URL do túnel não gerada (veja $STATE/tunnel.log)" >&2; exit 1; }
echo "$PUBLIC_URL" > "$STATE/preview.url"

# Confirma que a URL pública realmente responde (DNS do trycloudflare demora alguns segundos)
OK=0
for _ in $(seq 1 15); do
  code=$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$PUBLIC_URL/" || true)
  [[ "$code" =~ ^[23] ]] && { OK=1; break; }; sleep 2
  tunel_vivo || break
done
exigir_vivos

# Prints: só PNG verdadeiro, sem atalho e de dentro do projeto. Copiados para media/outbound/
# (única pasta de onde o OpenClaw envia mídia) com nome aleatório criado de forma exclusiva.
copiar_print() {
  python3 -I - "$PROJ_DIR" "$1" "$WORKSPACE" "$SLUG" <<'PY'
import os, stat, sys, tempfile
projeto, nome, ws, slug = sys.argv[1:5]
pasta = os.path.join(projeto, '.tmp')
saida = os.path.join(ws, 'media', 'outbound')
if os.path.islink(pasta):
    sys.exit(1)
try:
    fd = os.open(os.path.join(pasta, nome + '.png'), os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
except OSError:
    sys.exit(1)
with os.fdopen(fd, 'rb') as origem:
    info = os.fstat(origem.fileno())
    real = os.path.realpath(f'/proc/self/fd/{origem.fileno()}')
    if not (stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and info.st_size <= 10_000_000
            and real.startswith(os.path.realpath(projeto) + os.sep)):
        sys.exit(1)
    dados = origem.read(10_000_001)
if not dados.startswith(b'\x89PNG\r\n\x1a\n'):
    sys.exit(1)
os.makedirs(saida, exist_ok=True)
if os.path.realpath(saida) != os.path.join(os.path.realpath(ws), 'media', 'outbound'):
    sys.exit(1)
destino, caminho = tempfile.mkstemp(dir=saida, prefix=f'{slug}-{nome}-', suffix='.png')
with os.fdopen(destino, 'wb') as f:
    f.write(dados)
print(caminho)
PY
}
# Um pedido de parada durante a cópia só é atendido depois que o nome da cópia está em IMGS (lista da limpeza).
# O processo que copia ignora o sinal, para não morrer entre criar o arquivo e informar o nome.
PARADA_PEDIDA=0
trap 'PARADA_PEDIDA=1' INT TERM HUP
for n in preview mobile; do
  (( PARADA_PEDIDA == 0 )) || break
  if copia="$(trap '' INT TERM HUP; copiar_print "$n")"; then IMGS+=("$copia"); fi
done
trap 'exit 130' INT TERM HUP
(( PARADA_PEDIDA == 0 )) || exit 130
WARN=""; [[ $OK -eq 1 ]] || WARN=$'\n⚠️ URL ainda propagando; se não abrir, aguarde 1 min.'

"$WORKSPACE/scripts/notify.sh" "📸 *Preview do front-end — ${SLUG}*
🔗 ${PUBLIC_URL}${WARN}

Revise o visual e responda:
✅ #aprovar-ui ${SLUG}  (libera o back-end)
✏️ ou descreva os ajustes desejados." "${IMGS[@]}" 8>&- && AVISOU=1 || AVISOU=0
[[ ${#IMGS[@]} -eq 0 ]] || rm -f -- "${IMGS[@]}"
# se o aviso (texto ou qualquer imagem) falhar, o preview é encerrado
[[ $AVISOU -eq 1 ]] || { echo "ERRO: falha ao avisar no WhatsApp; preview encerrado" >&2; exit 1; }
exigir_vivos

SUCESSO=1
echo "$PUBLIC_URL"
