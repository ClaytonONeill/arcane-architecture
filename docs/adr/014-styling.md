# ADR 014: Tailwind v4 on our own tokens, Radix for behavior, Storybook for UI

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Styling

## Context

Accessible behavior for free, while the look comes from Section 8.6, not library defaults.

## Decision

Use Tailwind CSS v4 driven entirely by our own design tokens. Use Radix primitives (via shadcn/ui source) for behavior and accessibility only. Document `packages/ui` in Storybook.

## Consequences

- UI code uses design tokens only: no raw hex and no default Tailwind gray scales.
- UI must meet WCAG 2.2 AA, be keyboard reachable and have visible focus.

## References

- `docs/design.md` Section 2, row 014
