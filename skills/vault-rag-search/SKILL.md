---
name: vault-rag-search
description: Consulta obrigatória ao motor RAG híbrido (LanceDB + BM25) do Obsidian antes de propor arquiteturas ou código.
---
Sempre que precisar consultar decisões anteriores (ADRs), erros passados ou padrões de módulos no Obsidian:
1. Execute via terminal:
   `~/openclaw-workspace/.venv/bin/python3 ~/openclaw-workspace/scripts/obsidian_rag_engine.py --query "<sua busca>"`
2. Cite explicitamente o `caminho` e a `nota` retornados no JSON.
3. Nunca invente decisões arquiteturais se o retorno for `NENHUM_DOCUMENTO_VALIDADO_NO_VAULT`.

> Uso exclusivo do `vault-local` (Ollama). Agentes de nuvem não executam esta busca nem recebem o seu resultado.
