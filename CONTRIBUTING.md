# Como contribuir

Contribuições são bem-vindas, mas este é um projeto pessoal e experimental: abra uma *issue* antes de um PR grande.

- **Nunca** inclua dados pessoais, números de telefone, caminhos de usuário, IPs internos, chaves ou conteúdo de vault.
  Use placeholders (`<WHATSAPP_OPERADOR>`, `<WORKSPACE_DIR>`, `<ollama-local>`).
- Siga o fluxo: spec → testes que falham (red) → implementação (green) → revisão. Rode as duas suítes (veja o README).
- Portões e verificadores são código de segurança: mudanças neles precisam de teste que falhava antes.
- Commits em [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Antes de publicar uma cópia, use `scripts/exportar_publico.py`.
