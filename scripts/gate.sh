#!/usr/bin/env bash
# Portões HITL determinísticos. Uso:
#   gate.sh plano <slug>   (#aprovar)     -> 01-SPEC.md: status: aprovado + aprovado_por + data_aprovacao
#   gate.sh ui <slug>      (#aprovar-ui)  -> grava ui_aprovada no 01-SPEC.md (libera back-end)
#   gate.sh check <slug> <plano|ui>       -> exit 0 se o portão está aberto
set -euo pipefail
source "$(dirname "$0")/env.sh"
ACT="${1:-}"; SLUG="${2:-}"; WHICH="${3:-}"
[[ "$SLUG" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "slug inválido"; exit 2; }
SPEC="$VAULT_PROJ/$SLUG/01-SPEC.md"
# atalho na pasta do projeto ou na SPEC é recusado: a aprovação nunca pode atingir outro arquivo
[[ -L "$VAULT_PROJ/$SLUG" || -L "$SPEC" ]] && { echo "RECUSADO: a pasta do projeto ou a SPEC é um atalho"; exit 3; }
[[ -f "$SPEC" ]] || { echo "SPEC não encontrada: $SPEC"; exit 3; }
# Cabeçalho YAML: só vale se a PRIMEIRA linha for "---" e houver fechamento. Texto do corpo nunca conta.
fm() {
  awk '{ sub(/\r$/, "") }
       NR==1 { sub(/^\xef\xbb\xbf/, ""); if ($0 != "---") exit; next }
       $0=="---" { fechado=1; exit }
       { buf = buf $0 "\n" }
       END { if (fechado) printf "%s", buf }' "$SPEC"
}
gravar() { # pares chave valor: UMA única gravação atômica do cabeçalho
  python3 -I - "$SPEC" "$@" <<'PY'
import fcntl, os, re, stat, sys, tempfile
caminho, pares = sys.argv[1], sys.argv[2:]
pasta = os.path.dirname(caminho)
trava = os.open(pasta, os.O_RDONLY)
try:
    fcntl.flock(trava, fcntl.LOCK_EX)  # duas aprovações ao mesmo tempo não se atropelam
except OSError:
    pass  # alguns sistemas de arquivos não aceitam trava em pasta
fd = os.open(caminho, os.O_RDONLY | os.O_NOFOLLOW)  # recusa atalho
modo = stat.S_IMODE(os.fstat(fd).st_mode)
with os.fdopen(fd, encoding='utf-8-sig', newline='') as f:
    texto = f.read().replace('\r\n', '\n')
m = re.match(r'---\n(.*?\n)??---(?:\n|\Z)', texto, re.S)
if not m:
    sys.exit("SPEC sem cabeçalho YAML no início do arquivo")
cabecalho = (m.group(1) or '').rstrip('\n')
for chave, valor in zip(pares[::2], pares[1::2]):
    linha = f'{chave}: {valor}'
    if re.search(rf'^{chave}:', cabecalho, re.M):
        cabecalho = re.sub(rf'^{chave}:.*$', lambda _: linha, cabecalho, flags=re.M)
    else:
        cabecalho = (cabecalho + '\n' + linha).lstrip('\n')
# nome aleatório criado com O_EXCL: um atalho plantado de antemão nunca é seguido
saida, temporario = tempfile.mkstemp(dir=pasta, prefix='.01-SPEC.', suffix='.tmp')
try:
    with os.fdopen(saida, 'w', encoding='utf-8', newline='') as f:
        f.write(f'---\n{cabecalho}\n---\n' + texto[m.end():])
        f.flush()
        try:
            os.fchmod(f.fileno(), modo)
        except OSError:
            pass
        os.fsync(f.fileno())
    os.replace(temporario, caminho)
finally:
    if os.path.lexists(temporario):
        os.unlink(temporario)
PY
}
case "$ACT" in
  plano) gravar status aprovado aprovado_por '"Operador"' data_aprovacao "$(date -u +%FT%TZ)"
         "$WORKSPACE/scripts/vault_log_bg.sh" "$SLUG" decisao "Portão 1 aberto: plano aprovado" "O operador aprovou o plano (01-SPEC.md). Front-end liberado. Registrado por gate.sh."
         echo "Portão 1 aberto para $SLUG (front-end liberado)";;
  ui)    fm | grep -qE '^status:\s*aprovado\s*$' || { echo "Portão 1 ainda fechado"; exit 4; }
         # não aceita "pronto" sem prova: exige verificação automática válida para o código atual
         # projeto ausente (ex.: disco do Windows não montado) NÃO pode pular a verificação
         [[ -d "$WORKSPACE/projetos/$SLUG" ]] || { echo "Projeto não encontrado em projetos/$SLUG; portão não aberto"; exit 4; }
         "$WORKSPACE/scripts/verify_frontend.sh" "$SLUG" --check || exit 5
         gravar ui_aprovada true data_aprovacao_ui "$(date -u +%FT%TZ)"
         "$WORKSPACE/scripts/vault_log_bg.sh" "$SLUG" decisao "Portão 2 aberto: visual aprovado" "O operador aprovou a interface. Back-end liberado. Registrado por gate.sh."
         echo "Portão 2 aberto para $SLUG (back-end liberado)";;
  check) case "$WHICH" in
           plano) fm | grep -qE '^status:\s*aprovado\s*$';;
           ui)    fm | grep -qE '^status:\s*aprovado\s*$' && fm | grep -qE '^ui_aprovada:\s*true\s*$';;
           *) echo "use plano|ui"; exit 2;;
         esac;;
  *) echo "Uso: $0 plano|ui|check <slug> [plano|ui]"; exit 2;;
esac
