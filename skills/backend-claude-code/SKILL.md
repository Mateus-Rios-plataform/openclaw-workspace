---
name: backend-claude-code
description: Orquestração e desenvolvimento de back-end robusto utilizando o Claude Code CLI (APIs, regras de negócio, serviços, bancos de dados e integração TDD).
allowed-roles:
  - coder
---

# Backend Claude Code — Desenvolvimento de Back-end com Claude Code CLI

Esta skill rege a implementação do back-end através do Claude Code CLI no ambiente WSL2, ativada exclusivamente após a aprovação visual do front-end pelo usuário.

## Diretrizes Operacionais de Back-end

1. **Momento de Ativação:**
   - O desenvolvimento de back-end NUNCA se inicia antes de o usuário aprovar a interface gráfica no WhatsApp (`#aprovar-ui <slug>`).
   - A separação Front-end First -> Visual Approval -> Back-end garante que a experiência do usuário e os contratos de API estejam perfeitamente alinhados antes da escrita de regras complexas.

2. **Arquitetura Limpa e Padrões:**
   - Separação clara de responsabilidades: Controllers/Rotas -> Use Cases / Services -> Repositories / Modelos.
   - Validação estrita de entrada (ex.: Zod, Pydantic, Schemas estruturados).
   - Tratamento centralizado de erros com respostas JSON padronizadas e códigos HTTP semânticos (200, 201, 400, 401, 403, 404, 500).

3. **Execução Autônoma via Claude Code CLI no WSL2:**
   - O agente coder aciona rotinas de back-end via Claude Code CLI em sub-sessões controladas.
   - Todas as modificações em `src/` e `app/` devem seguir os contratos especificados no `01-SPEC.md`.

4. **Ciclo TDD Green:**
   - O back-end implementado deve fazer todos os testes do `tdd-tester` passarem (Phase Green).
   - O `cli-runner` é acionado para rodar a suíte de testes e certificar 100% de sucesso.
