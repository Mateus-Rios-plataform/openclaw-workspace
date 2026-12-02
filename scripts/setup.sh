#!/usr/bin/env bash
# Primeira configuração do workspace. Não instala nada e não grava segredos.
#   - confere as dependências e diz o que falta
#   - cria config/local.env (a partir do exemplo) e a estrutura do vault
#   - cria as pastas projetos/ e logs/
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

faltando=0
checar() {
  if command -v "$1" >/dev/null 2>&1; then printf '  ok   %s\n' "$1"
  else printf '  FALTA %s  (%s)\n' "$1" "$2"; faltando=1; fi
}
echo "Dependências:"
checar bash "shell"; checar python3 "Python 3.10+"; checar node "Node 20+ (testado com 24)"; checar git "controle de versão"
checar curl "usado pelos scripts"; checar ss "pacote iproute2"; checar openclaw "OpenClaw CLI"
for opcional in cloudflared gh ollama; do
  command -v "$opcional" >/dev/null 2>&1 && printf '  ok   %s (opcional)\n' "$opcional" || printf '  --   %s (opcional, veja docs/INSTALACAO.md)\n' "$opcional"
done

mkdir -p config logs projetos
if [[ ! -f config/local.env ]]; then
  cp config/local.env.example config/local.env
  chmod 600 config/local.env
  echo "Criado config/local.env — edite OLLAMA_BASE_URL e WHATSAPP_TARGET."
fi

VAULT="${VAULT_DIR:-$ROOT/vault}"
if [[ ! -e "$VAULT" ]]; then
  mkdir -p "$VAULT"/{01-Contexto-Global,02-Projetos-Ativos,03-Base-Conhecimento/{00-Inbox-Bruta,01-Conceitos-e-Padroes,04-MOCs-Mapas},99-Cofre-Privado}
  echo "Criado o vault de exemplo em $VAULT (aponte para o seu vault do Obsidian com: ln -sfn <pasta> vault)."
fi

if (( faltando )); then echo; echo "Instale o que falta (docs/INSTALACAO.md) e rode de novo."; exit 1; fi
echo "Pronto. Próximo passo: cp openclaw.example.json openclaw.json e siga docs/INSTALACAO.md."
