# ADR 015: Vitest for unit tests, Playwright for key flows

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Testing

## Context

Engine at ≥95% line coverage; schema 100%.

## Decision

Use Vitest for unit tests and Playwright for key flows.

## Consequences

- Every work package includes tests and passes `pnpm lint typecheck test build` (Section 9).

## References

- `docs/design.md` Section 2, row 015
