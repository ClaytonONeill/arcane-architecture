# Getting started (owner)

The full background is in `docs/design.md` Section 14. Do the parts in order and tick each step.

## Part 1: Put the kit in a new repo
- [ ] 1. On GitHub, create a new **private** repo named `arcane-architecture`. Leave it empty (no README, .gitignore or license).
- [ ] 2. Clone it and go into it:
      `git clone git@github.com:<you>/arcane-architecture.git && cd arcane-architecture`
- [ ] 3. Unzip the kit into the repo folder:
      `unzip ~/Downloads/arcane-architecture-agent-kit.zip -d .`
- [ ] 4. Check that the hidden folders came across (Finder hides them): `ls -la` should show `.claude`, `.github` and `.gitignore`.
- [ ] 5. Commit and push:
      `git add -A && git commit -m "docs: design doc and agent kit" && git push -u origin main`

## Part 2: Install local tools
- [ ] 6. Install Node.js (LTS), then run `corepack enable` (this gives you pnpm).
- [ ] 7. Install the GitHub CLI, then run `gh auth login`.
- [ ] 8. Install Docker Desktop and start it.
- [ ] 9. Install the Supabase CLI.
- [ ] 10. Install Claude Code (CLI and/or the VS Code extension) and sign in.

## Part 3: Create the Supabase project (production)
- [ ] 11. In the Supabase dashboard, create a new project. Save the database password in a password manager.
- [ ] 12. Write down four values for later: the **project ref** (in the project URL), the **project URL**,
      the **publishable (anon) key**, and the **transaction pooler connection string** (from the Connect button).
- [ ] 13. On GitHub, open Settings -> Developer settings -> OAuth Apps -> New OAuth App.
      - Homepage URL: `http://localhost:3000` for now.
      - Callback URL: copy it from Supabase -> Authentication -> Sign In / Providers -> GitHub.
      - Create the app, then generate a client secret.
- [ ] 14. Back in Supabase's GitHub provider page, paste the client ID and secret and enable it.
- [ ] 15. In Supabase -> Authentication -> URL Configuration:
      - Site URL: `http://localhost:3000` for now.
      - Redirect URLs: add `http://localhost:3000/**`.

## Part 4: Connect Claude Code to Supabase and Vercel
- [ ] 16. From the repo root, run:
      ```bash
      claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<your-project-ref>&read_only=true"
      claude mcp add --scope project --transport http vercel https://mcp.vercel.com
      ```
- [ ] 17. Start `claude`, type `/mcp`, and authenticate each server in the browser window that opens.
- [ ] 18. Commit and push the new `.mcp.json`:
      `git add .mcp.json && git commit -m "chore: add MCP servers" && git push`

## Part 5: Protect `main`
- [ ] 19. GitHub repo -> Settings -> General -> Pull Requests: allow **squash merging only**, and tick
      "Automatically delete head branches".
- [ ] 20. GitHub repo -> Settings -> Rules -> Rulesets -> New branch ruleset for `main`:
      require a pull request before merging, and block force pushes. From now on, nothing reaches `main` without a PR.

## Part 6: First work package (WP-01)
- [ ] 21. Open Claude Code in the repo (`claude`, or the VS Code extension) and paste:
      ```text
      Implement WP-01 from docs/design.md. Start in plan mode: read Sections 2, 3, 9 (WP-01) and 14, then show me a plan.
      After I approve, create branch wp/01-repo-scaffold, build it in small commits, keep checks green,
      push, and open a draft PR using the template.
      ```
- [ ] 22. Review the plan and approve it. When the PR is ready, review it on GitHub and squash-merge it.
- [ ] 23. Edit the `main` ruleset again and add **require status checks to pass**, selecting the CI check WP-01 created.

## Part 7: Connect Vercel (after WP-01 is merged)
- [ ] 24. In Vercel, Add New -> Project -> import `arcane-architecture`. Set **Root Directory** to `apps/web`. Deploy.
- [ ] 25. Copy the production URL Vercel gives you (for example `https://arcane-architecture.vercel.app`).
- [ ] 26. In Supabase -> Authentication -> URL Configuration: set Site URL to that production URL, and add
      redirect URLs for it and for preview deployments (for example `https://arcane-architecture.vercel.app/**` and
      `https://arcane-architecture-*.vercel.app/**`).
- [ ] 27. In the GitHub OAuth app, change the Homepage URL to the production URL.

## Part 8: After WP-06 (sign-in and database) is merged
- [ ] 28. Local environment: run `supabase start`, then copy `apps/web/.env.example` to `apps/web/.env.local`
      and fill it with the local values printed by `supabase status`. (Claude Code is blocked from reading this file.)
- [ ] 29. Production environment: in Vercel -> Project -> Settings -> Environment Variables, add the variables named in
      `.env.example`, using your Supabase values from step 12. Redeploy.
- [ ] 30. Run the first production migration from your machine: `pnpm db:migrate:prod`
      (it reads the production connection string as described in the WP-06 README).
- [ ] 31. Open the production URL and sign in with GitHub to confirm it works.

## Routine for every later work package
1. Start Claude Code and paste the prompt for the next work package (same shape as step 21, with its number and sections).
2. Approve the plan.
3. When the PR is ready, check its acceptance-criteria boxes and the Vercel preview link on the PR.
4. Squash-merge it.
5. If the PR added a file under `apps/web/drizzle/` (a migration), run `pnpm db:migrate:prod`.
6. Pull `main` locally: `git switch main && git pull`.
