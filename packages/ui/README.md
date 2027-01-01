# @arcane/ui

Presentational React components (Card, Board and so on), styled only with the design tokens from `docs/design.md` Section 8.6.
They use Radix primitives for behavior and accessibility, and Storybook documents them (ADR 014).

- **Owns:** presentational components and their stories.
- **May import:** `@arcane/schema` (types only), React, Radix, Tailwind.
- **Public entry:** `src/index.ts`, imported as `@arcane/ui`.

**Status:** scaffold only (WP-01). React, Tailwind, the tokens and Storybook land in WP-05.

## Scripts

| Command                              | What it does                         |
| ------------------------------------ | ------------------------------------ |
| `pnpm --filter @arcane/ui build`     | Compile `src/` to `dist/` with `tsc` |
| `pnpm --filter @arcane/ui test`      | Run Vitest                           |
| `pnpm --filter @arcane/ui typecheck` | Type-check including tests           |
| `pnpm --filter @arcane/ui lint`      | ESLint                               |
