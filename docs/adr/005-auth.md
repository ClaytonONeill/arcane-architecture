# ADR 005: Supabase Auth with GitHub OAuth

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Auth

## Context

Comes with Supabase; GitHub login suits developer users.

## Decision

Use Supabase Auth with GitHub OAuth.

## Consequences

- GitHub OAuth is set up only on the hosted project. Locally, sign in with Supabase's built-in email login, which local mail capture catches (Section 14.1).

## References

- `docs/design.md` Section 2, row 005
