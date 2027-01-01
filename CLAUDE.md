# Arcane Architecture

A card game that teaches software engineering. The full spec is `docs/design.md`.
Before any work package (WP-xx), read the sections it names plus Sections 2, 3 and 14.
`docs/design.md` and `docs/adr/` are the source of truth. If code and docs disagree, stop and ask.

## Commands
- Install: `pnpm i`
- Everything: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`
- One package: `pnpm --filter @arcane/engine test`
- Content: `pnpm content:validate` | `content:build` | `content:report`
- Local DB: `supabase start`, `pnpm db:generate`, `pnpm db:migrate`
- UI: `pnpm --filter @arcane/ui storybook`

## Non-negotiables
- `packages/engine` is pure: no React, Next, I/O, Date.now, Math.random, or card-ID branching.
- Dependencies flow web -> ui/engine -> schema. Import packages only via their public entry.
- Never read or print `.env*` files except `.env.example`. Never commit secrets.
- Never run migrations against anything but the local database.
- No new dependency without saying why in the PR. No new decision without an ADR in `docs/adr/`.
- UI uses design tokens only (Section 8.6). No raw hex, no default Tailwind gray scales.
- Accessibility: WCAG 2.2 AA, keyboard reachable, visible focus.

## Git
- One branch per work package: `wp/<nn>-<slug>`. Other prefixes: `fix/`, `content/`, `docs/`, `chore/`.
- Never commit to or push `main`. Never force-push. Never rewrite pushed history.
- Conventional Commits with package scopes: `feat(engine): ...`, `test(schema): ...`, `content(foundations): ...`.
- Commit small, working steps; every commit should build.
- Before opening a PR: `git pull --rebase origin main`, then the full check command above.
- Open the PR with `gh pr create` using `.github/pull_request_template.md`. Draft until CI is green.
- No AI attribution anywhere that reaches the remote: no `Co-Authored-By: Claude` trailers, no "Generated with Claude Code" footers, no attribution in PRs, READMEs, docs or comments. Remove any you find in editable text. Never rewrite pushed history to do it.

## Stop and ask the owner when
- A task needs changing a decision in docs/design.md Section 2 or an ADR.
- You would touch files outside the current work package's scope.
- A test still fails after 3 honest attempts, or the spec is ambiguous.
- You need a secret, an account change, or anything in production.

## Done means
All acceptance criteria in the work package are met and ticked in the PR, the checks pass,
READMEs are updated, and out-of-scope items are listed as follow-ups in the PR body.
