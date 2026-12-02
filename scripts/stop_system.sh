#!/usr/bin/env bash
set -euo pipefail
WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "🛑 Encerrando ecossistema OpenClaw..."

pkill -f '^openclaw-gateway' 2>/dev/null && echo "✅ OpenClaw Gateway finalizado." || echo "ℹ️ OpenClaw Gateway não estava rodando."
pkill -f "vault_watcher.py" 2>/dev/null && echo "✅ Vault Watcher finalizado." || echo "ℹ️ Vault Watcher não estava rodando."
"${WORKSPACE:-$HOME/openclaw-workspace}/scripts/sentinel.sh" stop 2>/dev/null && echo "✅ Sentinela finalizada." || echo "ℹ️ Sentinela não estava rodando."
pkill -f "cloudflared tunnel" 2>/dev/null && echo "✅ Túneis Cloudflare finalizados." || echo "ℹ️ Nenhum túnel ativo."

echo "🏁 Todos os serviços do workspace foram encerrados."
