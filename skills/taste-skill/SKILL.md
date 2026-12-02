---
name: taste-skill
description: Diretrizes de alto padrão estético, refinamento visual, proporções harmônicas e micro-interações para front-ends excepcionais.
allowed-roles:
  - coder
  - ui-vision
  - architect
---

# Taste Skill — Excelência e Bom Gosto Visual

Esta skill estabelece os critérios inegociáveis de qualidade estética e design refinado para qualquer interface desenvolvida no ecossistema.

## Princípios de Alto Padrão Visual (Taste)

1. **Hierarquia e Tipografia Impecável:**
   - Nunca use mais de 2 famílias tipográficas (uma Sans moderna para títulos/corpo, Mono apenas para dados/código).
   - Relação de escala tipográfica intencional (ex.: 12px / 14px / 16px / 20px / 28px / 36px / 48px).
   - `line-height` calibrado: títulos densos (`leading-tight` ~1.15 a 1.25), corpo legível (`leading-relaxed` ~1.5 a 1.6).
   - `letter-spacing`: suavemente negativo em títulos grandes (`tracking-tight` -0.02em) e normal/neutro no corpo.

2. **Espaçamento e Ritmo Espacial (Whitespace):**
   - Grade base de 8px (múltiplos: 4px, 8px, 16px, 24px, 32px, 48px, 64px).
   - O respiro é parte da interface: evite layouts comprimidos ou densidade excessiva sem propósito.
   - Agrupamento por proximidade (Gestalt): elementos relacionados ficam juntos; seções distintas recebem espaçamento generoso.

3. **Paleta de Cores e Contraste:**
   - Paleta contida e madura: 60% fundo neutro (dark ou light premium), 30% superfícies/cards elevados, 10% cor de destaque (accent).
   - Cores de acento vivas, porém elegantes, nunca cores saturadas cruas (#FF0000 / #00FF00 puro são proibidos).
   - Cores de texto semânticas com contraste WCAG AA mínimo (texto principal, secundário com 60% opacidade, terciário com 40%).

4. **Bordas, Camadas e Profundidade:**
   - Bordas sutis com opacidade (ex.: `1px solid rgba(255, 255, 255, 0.08)` no escuro ou `rgba(0, 0, 0, 0.06)` no claro).
   - Sombras compostas e suaves em camadas (drop-shadow suave e difuso, nunca sombras pretas duras).
   - Cantos arredondados orgânicos e consistentes (`rounded-xl` a `rounded-3xl`).

5. **Micro-interações e Estados:**
   - Transições suaves em hover, focus e active (`transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1)`).
   - Feedback visual imediato e elegante para cada clique ou entrada.
   - Estados de loading com skeleton screens sutis ou spinners minimalistas.
