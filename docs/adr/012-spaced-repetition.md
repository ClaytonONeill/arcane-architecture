# ADR 012: FSRS via ts-fsrs for spaced repetition

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Spaced repetition

## Context

Current standard algorithm; no need to write our own.

## Decision

Use FSRS for spaced repetition, through the `ts-fsrs` package.

## Consequences

- `ts-fsrs` is an `apps/web` dependency (Section 3).

## References

- `docs/design.md` Section 2, row 012
