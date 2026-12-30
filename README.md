# Arcane Architecture

A card game that teaches software engineering. Each card is one concept; scenarios teach how concepts combine to withstand real-world threats.

The full spec is [`docs/design.md`](docs/design.md). It and [`docs/adr/`](docs/adr/README.md) are the source of truth.

## Layout

A pnpm + Turborepo monorepo with one app and four packages. Every dependency points toward `packages/schema`, and only `apps/web` talks to the database.

```
apps/
  web/                 Next.js App Router app: routes, auth, database, Server Actions, game hook
packages/
  schema/              Zod schemas, types, validateSet            (imports: zod)
  engine/              Pure game rules, phases, evaluation         (imports: schema, xstate, a PRNG)
  content-build/       CLI: validate, build, art, report, prompt   (imports: schema, Node built-ins)
  ui/                  Presentational components, Storybook        (imports: schema types, React, Radix, Tailwind)
content/               Set data as JSON (added in WP-03/WP-04)
docs/
  design.md            Requirements and technical design
  adr/                 Architecture Decision Records 001–018
.claude/               Claude Code settings, path-scoped rules and skills
.github/               CI workflow and PR template
```

Shared config lives at the root: `tsconfig.base.json`, `eslint.config.mjs` (including the boundary rules), `.prettierrc.json` and `turbo.json`.

**Boundary rules** (Section 3): dependencies point `web → ui / engine / content bundles → schema`, and no package imports from `apps/*`. Each package is imported only through its public entry (`@arcane/<name>`, never a deep path). `packages/engine` must not import React, Next.js, Node I/O or lodash, and must not use `Math.random` or `Date.now`. ESLint enforces all of this, and `packages/engine/src/boundaries.test.ts` proves the rules fire.

## Getting started

Requires Node 22.12+ (see `.nvmrc`) and pnpm (`corepack enable`; the version is pinned in `package.json`).

```bash
pnpm i
pnpm build
pnpm test
```

| Command                                                  | What it does                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `pnpm lint && pnpm typecheck && pnpm test && pnpm build` | Every check CI runs (CI also runs `pnpm format:check`)          |
| `pnpm dev`                                               | Build packages, then start the web app on http://localhost:3000 |
| `pnpm --filter @arcane/engine test`                      | Run one package's task                                          |
| `pnpm format`                                            | Format the repo with Prettier                                   |

## Workflow

Work happens in work packages (`docs/design.md` Section 9), one branch and one PR each (ADR 016).

1. Start from an up-to-date `main`: `git switch main && git pull --ff-only origin main`.
2. Create a feature branch. Never commit to `main` or push it directly. Use `wp/<nn>-<slug>` for work packages; other prefixes are `fix/`, `content/`, `docs/` and `chore/`.
3. Make small Conventional Commits with package scopes, for example `feat(engine): ...`.
4. Before opening a PR: `git pull --rebase origin main`, then run the full check command.
5. Open a draft PR with the template. CI must be green. A human reviews and squash-merges.
6. After the merge, go back to `main` and pull the latest (`git switch main && git pull --ff-only origin main`), then delete the merged local branch.

See `CLAUDE.md` for the agent rules and `SETUP.md` for the owner's one-time setup.
