# @arcane/engine

The game rules: state, events, phases (XState v5), evaluation and the chaos round.
Pure, deterministic and event-sourced (ADR 007, ADR 008). See `docs/design.md` Section 6.

- **Owns:** game rules, phases, evaluation.
- **May import:** `@arcane/schema`, `xstate`, a small seeded PRNG.
- **Must not:** import React, Next.js, `apps/*`, `@arcane/ui`, `@arcane/content-build` or Node I/O modules.
  It must not call `Math.random` or `Date.now`, and it must not branch on card IDs.
- **Public entry:** `src/index.ts`, imported as `@arcane/engine`.

The root `eslint.config.mjs` enforces these boundaries. `src/boundaries.test.ts` proves it:
the test lints sample code as if it lived in this package and expects the forbidden imports to fail.

**Status:** scaffold only (WP-01). The engine core lands in WP-08 and the chaos phase in WP-11.

## Scripts

| Command                                  | What it does                            |
| ---------------------------------------- | --------------------------------------- |
| `pnpm --filter @arcane/engine build`     | Compile `src/` to `dist/` with `tsc`    |
| `pnpm --filter @arcane/engine test`      | Run Vitest, including the boundary test |
| `pnpm --filter @arcane/engine typecheck` | Type-check including tests              |
| `pnpm --filter @arcane/engine lint`      | ESLint                                  |
