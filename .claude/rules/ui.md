---
paths:
  - "packages/ui/**"
  - "apps/web/src/**/*.tsx"
---

# UI rules (docs/design.md Sections 8.3 and 8.6)

- Use design tokens from `packages/ui/src/tokens.css` only. No raw hex or rgb values, and no default Tailwind
  gray scales (`zinc-*`, `slate-*`, `gray-*`, `neutral-*`, `stone-*`).
- Fonts: Fraunces for display (20 px and above only), IBM Plex Sans for UI, IBM Plex Mono for code.
- Radix and shadcn/ui provide behavior and accessibility; restyle them fully with tokens.
- The card frame is original: no MTG frames, mana symbols, set symbols or logos. Always show the artist credit.
- WCAG 2.2 AA: 4.5:1 text contrast, 3:1 for large text and UI boundaries, a visible 2 px gold focus outline,
  full keyboard use, and never color alone to carry meaning (pair it with a glyph and a label).
- Every animation respects `prefers-reduced-motion` and the "plain" setting.
- Components in `packages/ui` take plain props and never import the engine or the database.
- Every component has a Storybook story.
