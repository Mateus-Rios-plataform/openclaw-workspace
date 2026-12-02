---
name: zettelkasten-atomizer
description: Transforma notas brutas em notas atômicas com frontmatter YAML, tags e [[wikilinks]] para manter o Graph View conectado.
---
Ao organizar ou criar notas no Obsidian:
1. Adicione frontmatter YAML (`tags`, `projeto`, `data`).
2. Conecte conceitos e decisões relacionadas usando `[[Nome-Exato-Da-Nota]]`.
3. Após salvar alterações no Vault, reindexe o banco executando:
   `~/openclaw-workspace/.venv/bin/python3 ~/openclaw-workspace/scripts/obsidian_rag_engine.py --index`
