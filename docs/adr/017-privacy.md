# ADR 017: Player data is private per user

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Privacy

## Context

Owner decision.

## Decision

Player data is private per user. No leaderboards or shared views.

## Consequences

- Every database query is scoped to the signed-in user.
- Shared progress between users is a non-goal for v1 (Section 1).

## References

- `docs/design.md` Section 2, row 017
