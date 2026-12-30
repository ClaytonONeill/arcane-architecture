# ADR 016: Claude Code works one work package per branch and PR

- **Status:** Accepted (2026-11-30, from `docs/design.md` Section 2)
- **Area:** Agent workflow

## Context

See Section 14.

## Decision

Claude Code (CLI and VS Code) works one work package per branch and PR. Humans merge. `main` is protected.

## Consequences

- All work happens on a feature branch (`wp/<nn>-<slug>`, `fix/`, `content/`, `docs/`, `chore/`); nothing is committed or pushed to `main` directly.
- After a PR is approved and merged, local `main` is updated with `git pull` before the next branch is cut.
- Three layers enforce this: `CLAUDE.md` guidance, `.claude/settings.json` permissions, and GitHub branch protection, which is the real guarantee.
- Secrets, money and production data stay manual and owner-only.

## References

- `docs/design.md` Section 2, row 016
