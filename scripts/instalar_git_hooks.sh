#!/usr/bin/env bash
# Instala os hooks FORA do workspace, para que um arquivo gravado no repositório não vire um hook ativo.
# Rode manualmente após revisar scripts/git-hooks/. Limite: o post-commit ainda chama scripts/vault_log_bg.sh.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$HOME/.config/openclaw/git-hooks"
mkdir -p "$DEST"; chmod 700 "$HOME/.config/openclaw" "$DEST"
install -m 500 -T "$ROOT/scripts/git-hooks/post-commit" "$DEST/post-commit.novo"
mv -f "$DEST/post-commit.novo" "$DEST/post-commit"
git -C "$ROOT" config core.hooksPath "$DEST"
echo "hooks instalados em $DEST"
