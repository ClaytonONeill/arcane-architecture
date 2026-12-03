---
paths:
  - "packages/engine/**"
---

# Engine rules (docs/design.md Section 6)

- The engine is a pure function: `(state, event) -> state`. Same content + seed + events = same state.
- Allowed imports: `@arcane/schema`, `xstate`, and the in-package seeded PRNG. Nothing else.
- Forbidden: React, Next, any I/O, `Date.now()`, `Math.random()`, lodash, and branching on card IDs, card names or set IDs.
  Behavior comes only from kinds, costs, tags, stats and `TagExpr` expressions.
- Every `RuleViolation` code has a unit test. Every phase transition has a unit test.
- Keep the replay property test (random legal event sequences replay to a deep-equal state) green.
- New mechanics need an RFC in `docs/rfcs/` and an ADR first (Section 15.3, step 2). Test them with neutral fixtures, not real set content.
- Coverage target: at least 95% of lines.
