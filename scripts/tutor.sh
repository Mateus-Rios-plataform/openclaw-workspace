#!/usr/bin/env bash
# Tutor local (Ollama). Uso: tutor.sh "pergunta" [--salvar]
source "$(dirname "$0")/env.sh"
exec "$WORKSPACE/.venv/bin/python3" "$WORKSPACE/scripts/tutor.py" "$@"
