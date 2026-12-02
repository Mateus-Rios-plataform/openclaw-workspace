# Vault: o "segundo cérebro"

O vault é uma pasta do Obsidian ligada ao workspace pelo link `vault`. Ele guarda contexto, specs, projetos, conhecimento e
um cofre que **nenhum agente de nuvem lê**.

```
vault/
├── 01-Contexto-Global/        convenções de código, stack padrão e preferências (lidas pelos agentes)
├── 02-Projetos-Ativos/<slug>/ 01-SPEC.md (status, aprovações), Sessoes/ e Decisoes/ registradas automaticamente
├── 03-Base-Conhecimento/
│   ├── 00-Inbox-Bruta/        pesquisa bruta (pesquisar.py)
│   ├── 01-Conceitos-e-Padroes/  notas atômicas (destilar.py), ligadas por [[links]]
│   └── 04-MOCs-Mapas/         _INDEX_NEURAL.md (indice_neural.py)
└── 99-Cofre-Privado/          credenciais e dados sensíveis: fora de qualquer leitura de nuvem e do RAG
```

## Como o vault é alimentado

| O que acontece | Quem faz | Como |
|---|---|---|
| Uma etapa termina ou uma decisão é tomada | você / agente | `scripts/vault_log.py --projeto <pasta> --tipo sessao\|decisao --titulo … --detalhes …`. O script grava o formato; o **Ollama local só resume** |
| Um commit é feito | hook `post-commit` | registra sozinho (instale com `scripts/instalar_git_hooks.sh`) |
| Um portão é aprovado | `gate.sh` | registra sozinho |
| Pesquisa de um tema | `scripts/pesquisar.py "tema" --url <pagina>` | baixa a página localmente; o `researcher` (Cohere, isolado, só `web_fetch`) sintetiza |
| Destilar em notas | `scripts/destilar.py` | o Ollama gera notas atômicas; links só para notas existentes |
| Mapa de notas | `scripts/indice_neural.py` | gera o `_INDEX_NEURAL.md` |
| Perguntar ao vault | `scripts/tutor.sh "pergunta" [--salvar]` | tutor 100% local; cita os arquivos usados |

## RAG híbrido local

`obsidian_rag_engine.py` indexa o vault em LanceDB (`.rag_db`, embeddings `nomic-embed-text` via Ollama) e combina
busca vetorial e BM25 por RRF. Roda só localmente. `vault_watcher.py` mantém o índice atualizado e **só indexa**.
Pastas bloqueadas (`99-Cofre-Privado`) nunca entram no índice.

> O `.rag_db` pode conter trechos das suas notas. Ele fica fora do Git (`.gitignore`).
