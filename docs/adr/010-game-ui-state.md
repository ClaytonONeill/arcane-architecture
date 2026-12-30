# ADR 010: A thin React hook over the engine for game UI state

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Game UI state

## Context

The engine is already the store; avoid a second source of truth.

## Decision

Drive game UI state with a thin React hook over the engine's `apply()`. No global state library in v1.

## Consequences

- The hook (`useGame`) lives in `apps/web`. Adding a global state library would need a new ADR.

## References

- `docs/design.md` Section 2, row 010
