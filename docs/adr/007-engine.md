# ADR 007: Pure, deterministic, event-sourced engine with seeded RNG

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Engine

## Context

Replayable, fully unit-testable, reusable across sets.

## Decision

Write the engine in pure TypeScript: deterministic, event-sourced, with a seeded RNG.

## Consequences

- `packages/engine` has no runtime dependencies on the app, the UI or the network. It may import only `@arcane/schema`, `xstate` and a small PRNG.
- No React, Next, I/O, `Date.now`, `Math.random` or card-ID branching in the engine. The root ESLint config enforces the import and global rules.
- Same content, seed and events always produce the same state.

## References

- `docs/design.md` Section 2, row 007
