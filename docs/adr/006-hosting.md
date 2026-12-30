# ADR 006: Vercel for the app, Supabase for database and auth

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Hosting

## Context

Standard Next.js deployment; both have free tiers.

## Decision

Host the app on Vercel, and the database and auth on Supabase.

## Consequences

- v1 must run on free tiers with no paid API calls (Section 2).
- The Vercel project's Root Directory is `apps/web`. Every PR gets a preview deployment; merges to `main` deploy production.

## References

- `docs/design.md` Section 2, row 006
