# @arcane/schema

Zod schemas and inferred TypeScript types for all content (cards, threats, scenarios, questions), plus `validateSet`.
Every other package depends on this one. See `docs/design.md` Section 5 and ADR 003.

- **Owns:** content schemas, types, `validateSet`.
- **May import:** `zod` only.
- **Public entry:** `src/index.ts`. Import it as `@arcane/schema`, never with a deep path.

**Status:** scaffold only (WP-01). The schemas land in WP-02.

## Scripts

| Command                                  | What it does                         |
| ---------------------------------------- | ------------------------------------ |
| `pnpm --filter @arcane/schema build`     | Compile `src/` to `dist/` with `tsc` |
| `pnpm --filter @arcane/schema test`      | Run Vitest                           |
| `pnpm --filter @arcane/schema typecheck` | Type-check including tests           |
| `pnpm --filter @arcane/schema lint`      | ESLint                               |
