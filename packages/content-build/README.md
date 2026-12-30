# @arcane/content-build

A CLI that validates and bundles `content/sets/*` and fetches Scryfall art metadata at build time.
It also reports question coverage and renders question-generation prompts. See `docs/design.md` Sections 4.1, 8.4 and 12.

- **Owns:** `validate`, `build`, `art`, `report` and `prompt` commands.
- **May import:** `@arcane/schema` and Node built-ins.
- **Public entry:** `src/index.ts`, imported as `@arcane/content-build`.

**Status:** scaffold only (WP-01). The commands and the root `content:*` scripts land in WP-03.

## Scripts

| Command                                         | What it does                         |
| ----------------------------------------------- | ------------------------------------ |
| `pnpm --filter @arcane/content-build build`     | Compile `src/` to `dist/` with `tsc` |
| `pnpm --filter @arcane/content-build test`      | Run Vitest                           |
| `pnpm --filter @arcane/content-build typecheck` | Type-check including tests           |
| `pnpm --filter @arcane/content-build lint`      | ESLint                               |
