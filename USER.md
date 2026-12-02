# USER.md - Perfil e Diretrizes do Usuário

## Diretrizes Ativas

<!-- observed: 2026-11-21 | status: active -->
- Always utilizar o WhatsApp (<WHATSAPP_OPERADOR>) como canal principal de comandos, aprovações e relatórios executivos.

<!-- observed: 2026-11-21 | status: active -->
- Always exigir o ciclo interativo do Arquiteto: formular perguntas de alinhamento caso necessário e enviar Resumo Executivo para aprovação (#aprovar <slug>) antes de qualquer código.

<!-- observed: 2026-11-21 | status: active -->
- Always aplicar desenvolvimento Front-end First com as skills `taste-skill` e `apple-design` para interfaces elegantes, com estética Apple/Cupertino e alto refinamento visual.

<!-- observed: 2026-11-21 | status: active -->
- Always exigir envio de capturas de tela (prints) e link de preview HTTPS via WhatsApp para validação e aprovação da interface gráfica (#aprovar-ui <slug>) antes de iniciar o back-end.

<!-- observed: 2026-11-21 | status: active -->
- Always utilizar o Claude Code CLI (`backend-claude-code`) para o desenvolvimento e orquestração da camada de back-end após aprovação da UI.

<!-- observed: 2026-11-21 | status: active -->
- Always submeter o código e layout de UI à auditoria e revisão visual do modelo de visão do `ui-vision` (veja a tabela de roteamento em AGENTS.md).

<!-- observed: 2026-11-21 | status: active -->
- Always manter a gestão de variáveis `.env`, segredos, cofre privado e motor de RAG LanceDB exclusivamente no hardware local (Ollama com Qwen 3 / Qwen 2.5 Coder na RTX 5070 8GB VRAM). Zero-Trust total com provedores externos de nuvem.
