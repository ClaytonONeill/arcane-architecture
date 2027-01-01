# ADR 008: XState v5 state machines for game phases

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Game phases

## Context

Phases and turns are explicit, visual and testable.

## Decision

Model game phases and turns as XState v5 state machines inside the engine.

## Consequences

- `xstate` is an allowed engine dependency (Section 3).
- Every phase transition gets a unit test.

## References

- `docs/design.md` Section 2, row 008
