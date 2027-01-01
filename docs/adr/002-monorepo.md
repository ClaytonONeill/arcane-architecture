# ADR 002: Monorepo with pnpm workspaces and Turborepo

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Repo

## Context

Package boundaries enforce engine purity; pnpm blocks undeclared imports; Turborepo orders and caches tasks.

## Decision

Use one monorepo managed with pnpm workspaces and Turborepo.

## Consequences

- The repo holds one app (`apps/web`) and four packages (`schema`, `engine`, `content-build`, `ui`) under the `@arcane/*` scope (Section 3).
- Dependencies point one way: `web → ui / engine / content bundles → schema`. Each package exposes one public entry, `src/index.ts`.
- pnpm's strict `node_modules` blocks undeclared imports, and an ESLint boundary rule blocks forbidden ones, such as React in the engine.
- `turbo.json` defines the `build`, `test`, `lint` and `typecheck` pipelines.

## References

- `docs/design.md` Section 2, row 002
