---
name: apple-design
description: Human Interface Guidelines da Apple aplicadas a interfaces web modernas (Cupertino design, frosted glass, SF Pro aesthetic, curvas contínuas e minimalismo funcional).
allowed-roles:
  - coder
  - ui-vision
  - architect
---

# Apple Design System — Human Interface Guidelines (Web Edition)

Diretrizes para criar interfaces inspiradas no ecossistema Apple (iOS, iPadOS, macOS, visionOS) com foco em elegância, clareza e profundidade material.

## 1. Superfícies e Materiais (Vibrancy & Blur)
- **Frosted Glass / Translucidez:** Utilize `backdrop-filter: blur(20px)` em cabeçalhos, barras de navegação flutuantes, modais e sidebars.
- **Camadas Materiais:**
  - Background Dark: `#000000` ou `#0B0C10` com sutis gradientes radiais.
  - Cartões Dark: `rgba(255, 255, 255, 0.05)` a `rgba(255, 255, 255, 0.08)`.
  - Background Light: `#F5F5F7` ou `#FAFAFC`.
  - Cartões Light: `#FFFFFF` com sombra `box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05)`.
- **Bordas Hairline:** `border: 1px solid rgba(255, 255, 255, 0.1)` (dark) ou `border: 1px solid rgba(0, 0, 0, 0.06)` (light).

## 2. Tipografia e Legibilidade
- **Famílias:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif`.
- **Mono:** `"SF Mono", "JetBrains Mono", monospace`.
- **Pesos:**
  - Títulos: Semibold (600) ou Medium (500) para manter a sofisticação sem agressividade.
  - Labels e botões: Medium (500).
  - Corpo de texto: Regular (400) com alta legibilidade.

## 3. Formas e Contornos
- **Continuous Curves (Squircle):** Evite cantos retos. Use raios generosos:
  - Botões / Pills: `border-radius: 9999px` (full rounded) ou `12px`.
  - Cards: `border-radius: 16px` ou `20px`.
  - Modais e Sheets: `border-radius: 24px` ou `32px`.
- **Segmented Controls:** Seletores com fundo cinza translúcido e o item ativo destacado em branco sólido com leve elevação (`box-shadow`).

## 4. Cores do Sistema (Apple Semantic Palette)
- **System Blue:** `#007AFF` (Light) / `#0A84FF` (Dark)
- **System Purple:** `#AF52DE` (Light) / `#BF5AF2` (Dark)
- **System Green:** `#34C759` (Light) / `#30D158` (Dark)
- **System Red:** `#FF3B30` (Light) / `#FF453A` (Dark)
- **Text Labels:**
  - Primário: `#000000` (Light) / `#FFFFFF` (Dark)
  - Secundário: `rgba(60, 60, 67, 0.6)` (Light) / `rgba(235, 235, 245, 0.6)` (Dark)
  - Terciário: `rgba(60, 60, 67, 0.3)` (Light) / `rgba(235, 235, 245, 0.3)` (Dark)

## 5. Capturas de Tela e Validação Visual (WhatsApp)
- Toda implementação visual deve ser testada e capturada em resolução nítida (1280x800 desktop e 390x844 mobile).
- Antes de apresentar ao usuário via WhatsApp, a interface passa pela auditoria do `ui-vision` (Gemma 4) para verificar fidelidade aos padrões Apple.
