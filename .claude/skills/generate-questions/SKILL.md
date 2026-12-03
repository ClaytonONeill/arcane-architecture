---
name: generate-questions
description: Write new multiple-choice clarification questions for Arcane Architecture cards. Use when asked to add questions for a card or set, or when content:report shows cards with fewer than 2 reviewed questions.
---

# Generate clarification questions

The full procedure, prompt rules and review checklist are in `docs/design.md` Section 12. Read it first.

1. Run `pnpm content:report` (or `--set <set-id>`) and pick cards with fewer than 2 reviewed questions.
   Note which angles each card is missing (why, tradeoff, failure-mode, alternative, misconception).
2. For each card, read its JSON, the threats it mitigates, any scenario that uses it, and its existing questions.
3. Write new questions that follow every rule in the Section 12.2 prompt template:
   one correct answer, real misconceptions as wrong options, a rationale for every option,
   varied correct letters, and no "all/none of the above".
4. Append them to `content/sets/<set>/questions/<card-id>.json` with the next free IDs and
   `source: { author: "claude", createdAt: "<today>", reviewed: false }`.
5. Run `pnpm content:validate`.
6. Commit on a `content/<set>-questions-<slug>` branch and open a PR. List each new question's ID and angle in the body.
   The owner reviews with the Section 12.3 checklist and sets `reviewed: true`. Never set it yourself.
