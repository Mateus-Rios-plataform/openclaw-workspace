---
name: intent-classifier
description: Classifica a intenção do usuário no WhatsApp/CLI entre Novo Projeto, Edição de Projeto Existente, Aprovação HITL (plano/UI) ou Status.
allowed-roles:
  - orchestrator
---

# Intent Classifier & WhatsApp Router Skill

## Regras de Classificação (Prioridade de Cima para Baixo)


1. **Aprovação do Plano (`#aprovar <slug>`)**
   - **Gatilhos:** `#aprovar <slug>`, "aprovo a spec", "pode implementar <projeto>".
   - **Ação:** Executar `scripts/gate.sh plano <slug>` e iniciar o **front-end** (`coder` com taste-skill + apple-design -> `cli-runner` prints/túnel -> `ui-vision`). Back-end NÃO inicia aqui.

1b. **Aprovação Visual (`#aprovar-ui <slug>`)**
   - **Ação:** Executar `scripts/gate.sh ui <slug>`; só então liberar `tdd-tester` -> `coder` (backend-claude-code) -> `cli-runner`. Ajustes pedidos em texto livre voltam ao `coder`.

2. **Consulta de Status (`#status`)**
   - **Gatilhos:** `#status` ou "quais projetos estão ativos?".
   - **Ação:** Listar diretórios em `vault/02-Projetos-Ativos/` e ler o campo `status:` do frontmatter de cada `01-SPEC.md`.

3. **Editar Projeto Existente (`#editar <projeto>` ou referência a projeto já existente)**
   - **Gatilhos:** `#editar <slug>`, "mexer no projeto", "alterar", "adicionar feature em", "corrigir", ou menção a um nome que já exista em `vault/02-Projetos-Ativos/` ou `_INDEX_NEURAL.md`.
   - **Ação Obrigatória:**
     1. Listar `vault/02-Projetos-Ativos/` para confirmar o diretório exato (se houver ambiguidade, perguntar ao usuário no WhatsApp antes de agir).
     2. Ler `01-SPEC.md` e `04-Changelog.md` do projeto encontrado.
     3. Acionar `architect` para propor a atualização na `01-SPEC.md`, redefinir `status: pending_approval` e pedir permissão ao usuário no WhatsApp antes de alterar código.

4. **Criar Novo Projeto (`#novo <slug>` ou demanda inédita)**
   - **Gatilhos:** `#novo <slug>`, "criar novo projeto", "começar do zero", ou escopo sem correspondência em `vault/02-Projetos-Ativos/`.
   - **Ação Obrigatória:**
     1. Verificar `vault/02-Projetos-Ativos/` para garantir que o `<slug>` ainda não existe (se já existir, tratar como **Edição** e avisar o usuário).
     2. Criar `vault/02-Projetos-Ativos/<slug>/`.
     3. Acionar `architect` (`spec-generator`) para redigir `01-SPEC.md` com `status: pending_approval`.
     4. Enviar resumo executivo no WhatsApp solicitando `#aprovar <slug>`.
