---
name: new-set
description: Add a new topic set (for example System Design, Algorithms or React) to Arcane Architecture, from Set Brief through release. Use when asked to add, plan or extend a topic set.
---

# Add a new topic set

The full playbook is `docs/design.md` Section 15. Read it, plus Sections 5 and 6, before starting.
Use `content/sets/foundations` as the reference set.

Work in stages, and stop for owner approval where marked.

1. **Set Brief.** Draft `docs/sets/<set-id>.md` from the template in Section 15.4. Open a `docs/` PR.
   STOP: the owner approves the brief.
2. **Engine fit.** Map every mechanic to an existing primitive. For each gap, write
   `docs/rfcs/<nnn>-<feature>.md` and an ADR, and propose a separate work package. Engine features are built and
   merged before any content. Never add set-specific engine or UI code.
3. **Scaffold.** `pnpm content:new-set <set-id> --prefix <p>` on branch `content/<set-id>-v1`.
4. **Author, in this order**, running `pnpm content:validate` after each step:
   tags and `set.json` -> keywords -> cards -> threats -> scenarios with reference solutions -> questions
   (use the `generate-questions` skill) -> art picks.
   STOP: show the owner the art picks as a table before committing them.
5. **Quality gates.** `pnpm content:report --set <set-id>` must pass every gate listed in Section 15.3, step 5.
6. **Release.** Set `version` to 1.0.0, add `CHANGELOG.md` in the set folder, and open the PR.
