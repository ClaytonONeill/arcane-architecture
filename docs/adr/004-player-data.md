# ADR 004: Supabase Postgres with Drizzle ORM for player data

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Player data

## Context

Owner knows Supabase; Drizzle gives TypeScript-defined tables and SQL migrations in Git.

## Decision

Store player data in Supabase Postgres, with tables defined in Drizzle ORM.

## Consequences

- Only `apps/web` talks to the database (Section 3).
- Agents run migrations only against the local Supabase stack; the owner runs production migrations (Section 14.1).

## References

- `docs/design.md` Section 2, row 004
