# ADR 001: Next.js App Router with React and strict TypeScript

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Framework

## Context

Owner's choice; mainstream; Server Components keep static content cheap.

## Decision

Use Next.js (App Router), React and TypeScript with `strict` enabled.

## Consequences

- `apps/web` is a Next.js App Router app; every package compiles with `strict: true` from `tsconfig.base.json`.
- Static content (the codex) can render on the server without client-side data fetching.

## References

- `docs/design.md` Section 2, row 001
