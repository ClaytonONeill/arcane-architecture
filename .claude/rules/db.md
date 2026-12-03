---
paths:
  - "apps/web/src/db/**"
  - "apps/web/drizzle/**"
  - "apps/web/src/app/**/actions.ts"
---

# Database rules (docs/design.md Sections 4.2 and 14.1)

- The schema lives in `apps/web/src/db/schema.ts`. Generate migrations with `pnpm db:generate` and commit them.
- Run migrations only against the local Supabase stack (`supabase start`, then `pnpm db:migrate`).
  Never run `db:migrate:prod`, `supabase db push`, or anything against the hosted project. The owner does that.
- Every query is scoped to the signed-in user: call `requireUser()` first and filter by its ID.
  Drizzle's connection bypasses row-level security, so this is the only protection.
- Create the `postgres` client with `prepare: false` (Supabase transaction pooler).
- Validate every Server Action's input with Zod before touching the database.
- Never read `.env*` files other than `.env.example`. Add new variables to `.env.example` with a comment.
