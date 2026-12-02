---
name: human-gate-approver
description: Aplica os portões HITL (#aprovar e #aprovar-ui) de forma determinística via scripts/gate.sh.
allowed-roles:
  - orchestrator
---
Nunca edite o frontmatter à mão. Use sempre o script:

- Usuário enviou `#aprovar <slug>` → `scripts/gate.sh plano <slug>` (grava `status: aprovado`, `aprovado_por`, `data_aprovacao`) e libera o front-end.
- Usuário enviou `#aprovar-ui <slug>` → `scripts/gate.sh ui <slug>` (grava `ui_aprovada: true`; recusa se o Portão 1 estiver fechado) e libera o back-end.
- Antes de acionar `tdd-tester`, `coder` ou `cli-runner`: `scripts/gate.sh check <slug> plano`; antes de qualquer back-end: `scripts/gate.sh check <slug> ui`. Código de saída ≠ 0 → interrompa e avise o usuário no WhatsApp.
- Status válidos em `01-SPEC.md`: `pending_approval` | `aprovado`.
