#!/usr/bin/env bash
# Prova real de que o front-end funciona. Uso:
#   verify_frontend.sh <slug>            roda build + abre as rotas + gera prints
#   verify_frontend.sh <slug> --check    só confere se há aprovação válida para o código atual
# Rotas: arquivo projetos/<slug>/.verify-routes (uma por linha). Padrão: /
#
# ATENÇÃO: o build executa o código do próprio projeto com as permissões de quem roda este script.
# O isolamento dessa execução ainda não existe (pacote 4). Aqui se garante que o VERIFICADOR em si
# não importe, encerre nem sobrescreva nada por influência de arquivos do projeto.
set -uo pipefail
source "$(dirname "$0")/env.sh"
SLUG="${1:-}"; MODE="${2:-run}"
[[ "$SLUG" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "Uso: $0 <slug> [--check]"; exit 2; }
PROJ="$WORKSPACE/projetos/$SLUG"; TMP="$PROJ/.tmp"; STAMP="$TMP/verify.ok"
[[ -d "$PROJ" ]] || { echo "Projeto não existe: $PROJ"; exit 2; }

fingerprint() { # hash do código E do build (dist/); qualquer alteração, inclusive atalho novo, invalida
  python3 -I - "$PROJ" <<'PY'
import hashlib, os, sys
raiz = sys.argv[1]
total = hashlib.sha256()


def falhar(erro):  # pasta que não pode ser listada NÃO pode ser ignorada em silêncio
    raise erro


for base, dirs, files in os.walk(raiz, onerror=falhar):
    dirs[:] = sorted(d for d in dirs if d not in ('node_modules', '.tmp', '.git'))
    atalhos = [d for d in dirs if os.path.islink(os.path.join(base, d))]
    for nome in sorted(files + atalhos):
        p = os.path.join(base, nome)
        if os.path.islink(p):
            item = 'atalho:' + os.readlink(p)
        else:
            with open(p, 'rb') as f:
                item = hashlib.sha256(f.read()).hexdigest()
        total.update(f'{os.path.relpath(p, raiz)}\0{item}\n'.encode('utf-8', 'surrogateescape'))
print(total.hexdigest())
PY
}
# Falha fechada: se o cálculo falhar ou não devolver um sha256 completo, não existe digital.
digital() {
  local d
  d="$(fingerprint)" || return 1
  [[ "$d" =~ ^[0-9a-f]{64}$ ]] || return 1
  printf '%s\n' "$d"
}
[[ "$MODE" == "--fingerprint" ]] && { digital; exit; }
if [[ "$MODE" == "--check" ]]; then
  # o carimbo é assinado (HMAC) com a chave do verificador: o hash puro não vale mais (ver scripts/carimbo.py)
  if atual="$(digital)" && [[ ! -L "$TMP" && -f "$STAMP" && ! -L "$STAMP" ]] \
     && python3 -I "$WORKSPACE/scripts/carimbo.py" conferir "$SLUG" "$atual" "$STAMP" 2>/dev/null; then exit 0; fi
  echo "SEM VERIFICAÇÃO VÁLIDA: rode scripts/verify_frontend.sh $SLUG"; exit 1
fi
"$WORKSPACE/scripts/gate.sh" check "$SLUG" plano || { echo "BLOQUEADO: SPEC não aprovada"; exit 4; }
fail() { echo; echo "❌ REPROVADO: $1"; exit 1; }

# Única forma de escrever em projetos/<slug>/.tmp: nunca segue atalho (nem na pasta, nem no arquivo).
#   no_tmp preparar            cria a pasta e remove a aprovação anterior
#   no_tmp publicar ORIG NOME  copia para .tmp/NOME trocando o que houver ali (o atalho é substituído, não seguido)
no_tmp() {
  python3 -I - "$TMP" "$@" <<'PY'
import os, secrets, sys
pasta, acao = sys.argv[1], sys.argv[2]
if acao == 'preparar':
    try:
        os.mkdir(pasta)
    except FileExistsError:
        pass
d = os.open(pasta, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)  # falha se .tmp for atalho
if acao == 'preparar':
    try:
        os.unlink('verify.ok', dir_fd=d)
    except FileNotFoundError:
        pass
else:
    origem, nome = sys.argv[3], sys.argv[4]
    with open(origem, 'rb') as f:
        dados = f.read()
    provisorio = f'.novo-{secrets.token_hex(8)}'
    fd = os.open(provisorio, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o644, dir_fd=d)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(dados)
        os.rename(provisorio, nome, src_dir_fd=d, dst_dir_fd=d)
    except BaseException:
        os.unlink(provisorio, dir_fd=d)
        raise
PY
}
# Estado privado, fora do projeto: logs, PID do servidor e prints
ESTADO="$HOME/.local/state/openclaw/verify/$SLUG"
mascara_original="$(umask)"; umask 077
mkdir -p "$ESTADO"
[[ ! -L "$ESTADO" ]] || fail "a pasta de estado do verificador é um atalho"
chmod 700 "$ESTADO"
exec 7>"$ESTADO/lock"
flock -w 900 7 || fail "outra verificação de '$SLUG' está em andamento"
# só com a trava em mãos: assim uma verificação que esperou apaga a aprovação da anterior
no_tmp preparar || fail "projetos/$SLUG/.tmp é um atalho ou não pode ser usado"
PRINTS="$ESTADO/prints"
rm -rf "$PRINTS"; mkdir "$PRINTS"; rm -f "$ESTADO/server.pid"
umask "$mascara_original"

# as rotas são conferidas antes de tudo: sem rota testada não existe aprovação
ler_rotas() { # recusa atalho/arquivo especial e nunca imprime o conteúdo (a saída pode ir a um modelo na nuvem)
  python3 -I - "$PROJ/.verify-routes" <<'PY'
import os, re, stat, sys


def recusar(motivo):
    print(motivo, file=sys.stderr)
    sys.exit(1)


try:
    fd = os.open(sys.argv[1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
except OSError:
    recusar('o arquivo é um atalho ou não pode ser lido')
with os.fdopen(fd, 'rb') as f:
    info = os.fstat(f.fileno())
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        recusar('precisa ser um arquivo comum, sem atalhos')
    dados = f.read(8193)
if len(dados) > 8192:
    recusar('arquivo grande demais (limite de 8 KB)')
try:
    texto = dados.decode('utf-8-sig')
except UnicodeDecodeError:
    recusar('não está em UTF-8')
rotas = []
for numero, linha in enumerate(texto.split('\n'), 1):
    linha = linha.strip()
    if not linha or linha.startswith('#'):
        continue
    if not re.fullmatch(r'/[A-Za-z0-9._~/-]{0,200}', linha):
        recusar(f'rota inválida na linha {numero}')
    rotas.append(linha)
if not rotas or len(rotas) > 50:
    recusar('é preciso ter de 1 a 50 rotas')
print('\n'.join(rotas))
PY
}
ROUTES=(/)
if [[ -e "$PROJ/.verify-routes" || -L "$PROJ/.verify-routes" ]]; then
  lista="$(ler_rotas 2>"$ESTADO/rotas.erro")" \
    || fail "nenhuma rota válida em .verify-routes: $(head -c 200 "$ESTADO/rotas.erro")"
  mapfile -t ROUTES <<< "$lista"
fi

cd "$PROJ" || exit 2
# python3 SEMPRE com -I: sem isso, um socket.py ou json.py plantado no projeto seria importado e executado
has_build() { [[ -f package.json ]] && python3 -I -c 'import json,sys;sys.exit(0 if json.load(open("package.json")).get("scripts",{}).get("build") else 1)'; }
uses_vite() { [[ -f package.json ]] && grep -q '"vite"' package.json; }
if has_build; then
  [[ -d node_modules ]] || ! uses_vite || fail "node_modules ausente (rode npm install)"
  echo "== build"; uses_vite && rm -rf dist
  # o build roda isolado (sem rede, sem a pasta pessoal, só o projeto gravável); ver scripts/build_isolado.sh
  if ! bash "$WORKSPACE/scripts/build_isolado.sh" "$PROJ" > "$ESTADO/build.log" 2>&1 7>&-; then
    tail -25 "$ESTADO/build.log"; fail "npm run build falhou ($(grep -c 'error TS' "$ESTADO/build.log") erros TS)"
  fi
  tail -6 "$ESTADO/build.log"
fi
if uses_vite; then
  [[ -f dist/index.html ]] || fail "build terminou sem gerar dist/index.html"
  # nunca `npx`: ele baixaria e rodaria uma ferramenta sem versão; usa só o vite que o projeto instalou
  [[ -x "$PROJ/node_modules/.bin/vite" ]] || fail "vite não está instalado no projeto (rode npm install; o verificador não baixa nada na hora)"
  SERVE=("$PROJ/node_modules/.bin/vite" preview --host 127.0.0.1 --strictPort --port)
else # site estático: serve dist/, public/ ou a raiz, o que tiver index.html
  ROOT=""; for d in dist public src .; do [[ -f "$d/index.html" ]] && { ROOT="$d"; break; }; done
  [[ -n "$ROOT" ]] || fail "nenhum index.html encontrado"
  SERVE=(python3 -I -m http.server --bind 127.0.0.1 --directory "$PROJ/$ROOT")
fi

testado="$(digital)" || fail "não foi possível calcular a digital do código (arquivo ou pasta ilegível?)"

PORT=$(python3 -I -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')
[[ "$PORT" =~ ^[0-9]+$ ]] || fail "não foi possível escolher uma porta"
SPID=""
# Encerra só o grupo que ESTE script criou: o PID vem de uma variável e é conferido pela porta na linha de comando
cleanup() {
  [[ "$SPID" =~ ^[0-9]+$ ]] && (( SPID > 1 )) || return 0
  local membro
  for membro in $(ps -eo pid=,pgid= | awk -v g="$SPID" '$2 == g { print $1 }'); do
    if [[ " $(tr '\0' ' ' < "/proc/$membro/cmdline" 2>/dev/null) " == *" $PORT "* ]]; then
      kill -TERM -- "-$SPID" 2>/dev/null || true
      break
    fi
  done
  SPID=""
}
trap "trap '' INT TERM HUP; cleanup" EXIT
PEDIDO=0; trap 'PEDIDO=1' INT TERM HUP  # um sinal durante a partida não pode deixar o servidor órfão
setsid -f bash -c 'echo $$ > "$1"; shift; exec "$@"' _ "$ESTADO/server.pid" "${SERVE[@]}" "$PORT" \
  > "$ESTADO/server.log" 2>&1 < /dev/null 7>&-
for _ in $(seq 1 50); do [[ -s "$ESTADO/server.pid" ]] && break; sleep 0.1; done
SPID="$(cat "$ESTADO/server.pid" 2>/dev/null || true)"
trap 'exit 130' INT TERM HUP
(( PEDIDO == 0 )) || exit 130
for _ in $(seq 1 60); do curl -s -m 2 -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 1; done

echo "== rotas"
rotas_ok=1
( cd "$ESTADO" && timeout 600 node "$WORKSPACE/scripts/verify_routes.cjs" "http://127.0.0.1:$PORT" "$PRINTS" "${ROUTES[@]}" 7>&- ) \
  || rotas_ok=0
# os prints vão para o projeto mesmo quando reprova, para ajudar a corrigir
for png in "$PRINTS"/*.png; do
  [[ -f "$png" ]] || continue
  no_tmp publicar "$png" "$(basename "$png")" || fail "não foi possível publicar os prints em .tmp/"
done
(( rotas_ok == 1 )) || fail "há rotas com erro ou vazias"
atual="$(digital)" || fail "não foi possível calcular a digital do código (arquivo ou pasta ilegível?)"
[[ "$atual" == "$testado" ]] || fail "o código ou o build mudou durante o teste das rotas; rode a verificação de novo"
carimbo="$(python3 -I "$WORKSPACE/scripts/carimbo.py" assinar "$SLUG" "$atual")" \
  && printf '%s\n' "$carimbo" > "$ESTADO/verify.ok" && no_tmp publicar "$ESTADO/verify.ok" verify.ok \
  || fail "não foi possível gravar a aprovação"
echo; echo "✅ APROVADO na verificação automática. Prints em $TMP/"
