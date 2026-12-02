#!/usr/bin/env bash
# Roda `npm run build` de um projeto isolado (bubblewrap): sem rede, sem a sua pasta pessoal, sem as variáveis de
# ambiente do verificador e com SÓ a pasta do projeto gravável. O build executa código do projeto (e das dependências
# dele); este isolamento limita o estrago de um pacote malicioso ou de um agente que plantou código no build.
#
# Uso: build_isolado.sh <pasta-do-projeto>
# Saída do build em stdout/stderr; o código de saída é o do build.
#   OPENCLAW_BUILD_SEM_ISOLAMENTO=1  roda sem isolamento (decisão sua, avisada na saída). Sem isso, se o bwrap não
#                                    existir ou não funcionar, o build NÃO roda (falha fechada, código 97).
#   OPENCLAW_BWRAP                   caminho do bwrap (padrão: bwrap do PATH)
# `npm install` fica FORA deste isolamento (precisa de rede) e é feito por você, antes da verificação.
set -uo pipefail
PROJ="${1:-}"
[[ -n "$PROJ" && -d "$PROJ" ]] || { echo "Uso: $0 <pasta-do-projeto>" >&2; exit 2; }
PROJ="$(realpath "$PROJ")"
TEMPO="${OPENCLAW_BUILD_TEMPO:-600}"
[[ "$TEMPO" =~ ^[0-9]{1,5}$ ]] || TEMPO=600

if [[ "${OPENCLAW_BUILD_SEM_ISOLAMENTO:-}" == 1 ]]; then
  echo "⚠️  BUILD SEM ISOLAMENTO (OPENCLAW_BUILD_SEM_ISOLAMENTO=1): o código do projeto roda com as suas permissões" >&2
  cd "$PROJ" && exec timeout "$TEMPO" npm run build
fi

BWRAP="${OPENCLAW_BWRAP:-bwrap}"
recusar() {
  echo "❌ build não executado: $1" >&2
  echo "   Instale o bubblewrap (sudo apt install bubblewrap) ou, sabendo do risco, use OPENCLAW_BUILD_SEM_ISOLAMENTO=1." >&2
  exit 97
}
command -v "$BWRAP" >/dev/null 2>&1 || recusar "bwrap não encontrado"
NODE="$(command -v node)" || recusar "node não encontrado"
NODE_BIN="$(dirname "$(realpath "$NODE")")"
NODE_RAIZ="$(dirname "$NODE_BIN")"           # contém bin/ e lib/node_modules (npm)
CASA="${HOME:-/nonexistent}"

ARGS=(--unshare-all --die-with-parent --new-session --clearenv
      --ro-bind / / --tmpfs /tmp --tmpfs /mnt --tmpfs /run --dev /dev --proc /proc)
[[ "$CASA" != "/" && -d "$CASA" ]] && ARGS+=(--tmpfs "$CASA")
# o node pode estar dentro da pasta pessoal (nvm): devolve só ele, somente leitura
case "$NODE_RAIZ" in "$CASA"/*|/mnt/*|/tmp/*) ARGS+=(--ro-bind "$NODE_RAIZ" "$NODE_RAIZ");; esac
ARGS+=(--bind "$PROJ" "$PROJ" --chdir "$PROJ"
       --setenv PATH "$NODE_BIN:/usr/local/bin:/usr/bin:/bin" --setenv HOME /tmp
       --setenv npm_config_cache /tmp/.npm --setenv LANG C.UTF-8 --setenv CI 1)

# o bwrap precisa funcionar de verdade nesta máquina (namespaces de usuário podem estar bloqueados)
"$BWRAP" "${ARGS[@]}" -- true >/dev/null 2>&1 || recusar "o bwrap não conseguiu criar o isolamento nesta máquina"

exec "$BWRAP" "${ARGS[@]}" -- timeout "$TEMPO" npm run build
