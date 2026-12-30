# @arcane/web

The Next.js (App Router) app: routes, auth, database access, Server Actions and the `useGame` hook.
It is the only workspace member that talks to Supabase. See `docs/design.md` Section 8 and ADRs 001, 004–006, 009 and 010.

- **May import:** every `@arcane/*` package (through its public entry), Next.js, Supabase, Drizzle, TanStack, `ts-fsrs`.
- **Nothing imports from this app.** The ESLint boundary rules in the root `eslint.config.mjs` enforce that.

**Status:** scaffold only (WP-01). There is one unstyled placeholder page that lists the wired workspace packages.
The shell, auth and database arrive in WP-06, and the codex pages in WP-07.

## Layout

```
src/app/      App Router routes (layout.tsx, page.tsx)
src/lib/      app-level helpers and their tests
```

## Scripts

| Command                               | What it does                                  |
| ------------------------------------- | --------------------------------------------- |
| `pnpm --filter @arcane/web dev`       | Start the dev server on http://localhost:3000 |
| `pnpm --filter @arcane/web build`     | Production build (`next build`)               |
| `pnpm --filter @arcane/web typecheck` | Generate route types, then `tsc --noEmit`     |
| `pnpm --filter @arcane/web lint`      | ESLint (shared config plus Next.js rules)     |
| `pnpm --filter @arcane/web test`      | Run Vitest                                    |

Run `pnpm dev` from the repo root to build the packages first and then start the app.
On Vercel, the project's Root Directory is `apps/web` (Section 14.1).
