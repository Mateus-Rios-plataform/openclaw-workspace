#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/env.sh"

AGENT="${1:-architect}"
QUERY="${2:-}"
PROJECT_SCOPE="${3:-global}"

if [[ -z "$QUERY" ]]; then
  echo "Uso: ./scripts/run_agent.sh <agente> \"<pergunta ou tarefa>\" [escopo_projeto]"
  exit 1
fi

# Zero-Trust: trechos do vault só vão para o agente local. Agentes de nuvem recebem apenas a tarefa.
if [[ "$AGENT" == "vault-local" ]]; then
  RAG_JSON=$("$WORKSPACE/.venv/bin/python3" "$WORKSPACE/scripts/obsidian_rag_engine.py" \
    --query "$QUERY" --project "$PROJECT_SCOPE")
  PROMPT="IMPORTANTE: Responda diretamente em texto estruturado. NÃO emita chamadas de ferramenta (JSON tool calls).
Baseie sua resposta nos trechos validados do Vault do Obsidian abaixo, citando os caminhos exatos das notas:

=== CONTEXTO RECUPERADO DO OBSIDIAN (RAG) ===
$RAG_JSON
=============================================

SOLICITAÇÃO:
$QUERY"
else
  PROMPT="$QUERY"
fi

LOCAL_FLAG="--local"
curl -s -m 2 -o /dev/null http://127.0.0.1:18789/ && LOCAL_FLAG=""   # gateway no ar: usa o gateway
openclaw agent $LOCAL_FLAG --agent "$AGENT" \
  --session-id "${AGENT}-$(date +%s)" \
  --message "$PROMPT"
