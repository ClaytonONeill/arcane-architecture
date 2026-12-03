---
paths:
  - "content/**"
---

# Content rules (docs/design.md Sections 4.1, 5, 12, 15)

- IDs are lowercase slugs with the set prefix (`fnd.strategy`, `thr.god-class`, `scn.payment-providers`, `q.fnd.strategy.001`).
  Never rename or reuse a committed ID: player data refers to it.
- One card, threat or scenario per file. Questions live in `questions/<card-id>.json` as an array.
- Every tag used must be declared in the set's `set.json`.
- Run `pnpm content:validate` after every change. Reference solutions must pass the engine.
- Only questions with `source.reviewed: true` ship. Never set `reviewed: true` yourself: the owner does that after
  using the review checklist in Section 12.3.
- Art picks (`art.scryfallId`) are proposed to the owner as a table and committed only after approval.
- Don't edit another set's files while working on a set.
