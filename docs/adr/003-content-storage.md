# ADR 003: Content as JSON files validated by Zod at build time

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Content storage

## Context

Versioned, reviewable, writable by agents; a bad card fails CI.

## Decision

Store content as JSON files in `content/`, validated by Zod at build time.

## Consequences

- Content is authored by the owner, often by prompting Claude and committing the result. Tooling must make that loop fast and safe.
- Nothing written by a player is ever stored in `content/`, and no content is ever stored in the database (Section 4).
- `packages/schema` owns the Zod schemas; `packages/content-build` validates and bundles the files.

## References

- `docs/design.md` Section 2, row 003
