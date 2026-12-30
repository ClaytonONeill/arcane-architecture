# Architecture Decision Records

Each file records one decision. ADRs 001–018 come from the decision table in `docs/design.md` Section 2.

To change a decision, don't edit an accepted ADR. Add a new ADR that supersedes it, and set the old one's status to
`Superseded by ADR NNN`. Any work package that makes a decision not covered here adds an ADR (Section 9).

| ADR                             | Area              | Decision                                                            |
| ------------------------------- | ----------------- | ------------------------------------------------------------------- |
| [001](001-framework.md)         | Framework         | Next.js App Router with React and strict TypeScript                 |
| [002](002-monorepo.md)          | Repo              | Monorepo with pnpm workspaces and Turborepo                         |
| [003](003-content-storage.md)   | Content storage   | Content as JSON files validated by Zod at build time                |
| [004](004-player-data.md)       | Player data       | Supabase Postgres with Drizzle ORM for player data                  |
| [005](005-auth.md)              | Auth              | Supabase Auth with GitHub OAuth                                     |
| [006](006-hosting.md)           | Hosting           | Vercel for the app, Supabase for database and auth                  |
| [007](007-engine.md)            | Engine            | Pure, deterministic, event-sourced engine with seeded RNG           |
| [008](008-game-phases.md)       | Game phases       | XState v5 state machines for game phases                            |
| [009](009-client-data.md)       | Client data       | TanStack Query, Table and Form on the client                        |
| [010](010-game-ui-state.md)     | Game UI state     | A thin React hook over the engine for game UI state                 |
| [011](011-feedback.md)          | Feedback          | Rule checks, chaos round and pre-written questions; no LLM          |
| [012](012-spaced-repetition.md) | Spaced repetition | FSRS via ts-fsrs for spaced repetition                              |
| [013](013-art.md)               | Art               | Hand-picked Scryfall art crops with a committed metadata manifest   |
| [014](014-styling.md)           | Styling           | Tailwind v4 on our own tokens, Radix for behavior, Storybook for UI |
| [015](015-testing.md)           | Testing           | Vitest for unit tests, Playwright for key flows                     |
| [016](016-agent-workflow.md)    | Agent workflow    | Claude Code works one work package per branch and PR                |
| [017](017-privacy.md)           | Privacy           | Player data is private per user                                     |
| [018](018-set-roadmap.md)       | Set roadmap       | Set roadmap: Foundations, System Design, Algorithms, React          |

## Template

Copy this into `docs/adr/NNN-short-slug.md`, using the next free number.

```markdown
# ADR NNN: <decision in a few words>

- **Status:** Proposed | Accepted (YYYY-MM-DD) | Superseded by ADR NNN
- **Area:** <area>

## Context

<the problem and the forces at play>

## Decision

<what we will do>

## Consequences

- <what becomes easier or harder, and what follows from it>

## References

- <design doc sections, RFCs, PRs>
```
