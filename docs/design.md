# Arcane Architecture — Requirements & Technical Design (v0.1)

Nov 30, 2026 · @Clay

## 1. Overview

Arcane Architecture (working title) is a web app that teaches software engineering through a Magic: The Gathering–style card game. Each card is one concept. Scenarios and, later, full matches teach how concepts combine to withstand real-world threats.

**Users:** the owner plus 1–2 others. Content spans junior to senior level.

**Goals**

1. **Learn** one concept per card, readable in under 30 seconds (the codex).
2. **Apply** concepts in scenarios: requirements, a budget and a threat deck, with more than one valid solution.
3. **Reinforce** understanding with clarification questions after correct plays, plus spaced repetition.
4. **Grow** toward full turn-based gameplay on the same engine.
5. **Teach through the code itself:** the codebase demonstrates the patterns it teaches.
6. **Stay content-agnostic:** a new subject (Algorithms, React, Rust) is a new content pack, not an engine change.

**Non-goals for v1:** LLM grading or any paid API spend, monetization, player-vs-player, native mobile apps, an in-app content editor, generated art, shared progress between users (each user's data is private).

**How agents should use this doc.** Sections 2–8 are the contracts: decisions, data, schema, engine, feedback and app. Section 9 breaks the build into work packages. Each package lists its dependencies, deliverables, acceptance criteria and what is out of scope. Do not change a decision in Section 2 without adding a new ADR. *MUST* means required, *SHOULD* means expected unless there is a written reason not to.

## 2. Constraints and decisions

v1 is a free web app for 1–3 users. It must run on free hosting tiers with no paid API calls.

**Constraints**

- **Free and non-commercial.** This is required by the Wizards of the Coast Fan Content Policy for using MTG art. No paywall, no sale of content.
- **No paid API spend in v1.** Supabase and Vercel free tiers only.
- **Web only**, desktop-first. Must be usable on a tablet.
- **Content is authored by the owner**, often by prompting Claude manually and committing the result. Tooling must make that loop fast and safe.

**Decisions.** Each row becomes an ADR file in `docs/adr/` during WP-01.

| ADR | Area | Decision | Why |
| --- | --- | --- | --- |
| 001 | Framework | Next.js (App Router), React, TypeScript `strict` | Owner's choice; mainstream; Server Components keep static content cheap |
| 002 | Repo | Monorepo: pnpm workspaces + Turborepo | Package boundaries enforce engine purity; pnpm blocks undeclared imports; Turborepo orders and caches tasks |
| 003 | Content storage | JSON files in `content/`, validated by Zod at build time | Versioned, reviewable, writable by agents; a bad card fails CI |
| 004 | Player data | Supabase Postgres + Drizzle ORM | Owner knows Supabase; Drizzle gives TypeScript-defined tables and SQL migrations in Git |
| 005 | Auth | Supabase Auth, GitHub OAuth | Comes with Supabase; GitHub login suits developer users |
| 006 | Hosting | Vercel (app) + Supabase (database, auth) | Standard Next.js deployment; both have free tiers |
| 007 | Engine | Pure TypeScript, deterministic, event-sourced, seeded RNG | Replayable, fully unit-testable, reusable across sets |
| 008 | Game phases | XState v5 state machines inside the engine | Phases and turns are explicit, visual and testable |
| 009 | Client data | TanStack Query (player data), TanStack Table (codex), TanStack Form (forms) | Owner's choice; each fills a real need |
| 010 | Game UI state | A thin React hook over the engine's `apply()`; no global state library in v1 | The engine is already the store; avoid a second source of truth |
| 011 | Feedback | Rule checks + chaos round + pre-written multiple-choice questions. No LLM | Zero running cost; questions are written once and reused |
| 012 | Spaced repetition | FSRS via the `ts-fsrs` package | Current standard algorithm; no need to write our own |
| 013 | Art | Scryfall art crops, hand-picked per card, metadata cached in a committed manifest | No live API dependency; artist credited |
| 014 | Styling | Tailwind CSS v4 driven entirely by our own design tokens; Radix primitives (via shadcn/ui source) for behavior and accessibility only; Storybook for `packages/ui` | Accessible behavior for free, while the look comes from Section 8.6, not library defaults |
| 015 | Testing | Vitest (unit), Playwright (key flows) | Engine at ≥95% line coverage; schema 100% |
| 016 | Agent workflow | Claude Code (CLI and VS Code) works one work package per branch and PR; humans merge; `main` is protected | Section 14 |
| 017 | Privacy | Player data is private per user; no leaderboards or shared views | Owner decision |
| 018 | Set roadmap | Foundations → System Design → Algorithms → React | System Design is the owner's main goal; Section 15 covers how any set is added |

## 3. Architecture

The repo is a pnpm + Turborepo monorepo with one app and four packages. Every dependency points toward `packages/schema`, and only `apps/web` talks to the database.

```mermaid
flowchart TD
  scry[Scryfall API<br/>build time only]
  web[apps/web · Next.js<br/>routes, Server Actions, useGame]
  supa[(Supabase<br/>Postgres + Auth)]
  cb[packages/content-build<br/>validate, build, art, prompt]
  eng[packages/engine<br/>pure rules, XState, seeded RNG]
  ui[packages/ui<br/>Card, Board, Storybook]
  content[content/sets/*<br/>JSON]
  schema[packages/schema<br/>Zod + types]
  web --> supa
  web --> eng
  web --> ui
  cb -. bundles .-> web
  cb -. content:art .-> scry
  content -. reads .-> cb
  cb --> schema
  eng --> schema
  ui --> schema
```

The engine is the core of the product, and it has no runtime dependencies on the app, the UI or the network. `apps/web` and `packages/ui` also import types from `schema`; those arrows are left out for clarity.

| Package | Owns | May import |
| --- | --- | --- |
| `packages/schema` | Zod schemas, types, `validateSet` | `zod` |
| `packages/engine` | Game rules, phases, evaluation | `schema`, `xstate`, a small PRNG |
| `packages/content-build` | CLI: validate, build, art, report, prompt | `schema`, Node built-ins |
| `packages/ui` | Presentational components, Storybook | `schema` (types only), React, Radix, Tailwind |
| `apps/web` | Routes, auth, database, Server Actions, game hook | All packages, Next.js, Supabase, Drizzle, TanStack, `ts-fsrs` |
| `content/` | Set data as JSON | Not code; read only by `content-build` |

**Boundary rules (MUST):**

- Dependencies point one way: `web → ui / engine / content bundles → schema`. No package imports from `apps/*`.
- pnpm's strict `node_modules` blocks undeclared imports. An ESLint boundary rule blocks forbidden ones, such as React in the engine.
- Each package exposes one public entry (`src/index.ts`). Deep imports like `@arcane/engine/src/internal/x` are forbidden.
- Package names use the `@arcane/*` scope, for example `@arcane/engine`.

## 4. Data

Content lives in Git as files. Player data lives in Supabase Postgres. Nothing written by a player is ever stored in `content/`, and no content is ever stored in the database.

### 4.1 Content files

```
content/
  sets/
    foundations/
      set.json              # SetDefinition
      keywords.json         # Keyword[]
      cards/<card-id>.json  # one Card per file
      threats/<id>.json     # one Threat per file
      scenarios/<id>.json   # one Scenario per file
      questions/<card-id>.json  # ClarifyQuestion[] for that card
  art-manifest.json         # generated by `pnpm content:art`, committed
```

- IDs are stable, lowercase slugs with a set prefix: `fnd.strategy`, `thr.god-class`, `scn.payment-providers`, `q.fnd.strategy.001`. An ID MUST NOT be renamed or reused once committed, because player data refers to it.
- `pnpm content:validate` checks every file against the schema (Section 5) and checks cross-references: every referenced card, keyword, threat and tag exists. It runs in CI and as a pre-commit hook.
- `pnpm content:build` writes one bundle per set to `apps/web/src/generated/`. The web app imports these bundles; it never reads `content/` directly.
- Each bundle carries a `contentVersion`: the set's semver plus the short Git SHA. Attempts record it so old results stay interpretable.

### 4.2 Player data (Supabase Postgres, defined in Drizzle)

| Table | Key columns | Purpose | Phase |
| --- | --- | --- | --- |
| `profiles` | `id` (= `auth.users.id`), `display_name`, `settings` jsonb | Preferences: reminder text on/off, question frequency | 1 |
| `card_mastery` | PK (`user_id`, `card_id`), `fsrs` jsonb, `updated_at` | FSRS state per card: stability, difficulty, due, reps, lapses | 4 |
| `review_log` | `id`, `user_id`, `card_id`, `rating` 1–4, `source` (`codex` \| `question` \| `review`), `reviewed_at` | History used by FSRS and progress pages | 4 |
| `scenario_attempts` | `id`, `user_id`, `scenario_id`, `content_version`, `seed`, `events` jsonb, `result` jsonb, `started_at`, `completed_at` | Seed + events = the whole game; `result` caches the evaluation | 2 |
| `question_responses` | `id`, `user_id`, `question_id`, `attempt_id` (nullable), `chosen_option_id`, `correct`, `answered_at` | Answers to clarification questions | 4 |

Rules for the database layer:

- Schema in `apps/web/src/db/schema.ts`; migrations generated by `drizzle-kit` and committed.
- All reads and writes go through server code (Server Actions or route handlers). The browser never holds a database connection string.
- Drizzle connects with a privileged role, so Supabase row-level security does not apply to its queries. Every query MUST filter by the signed-in user's ID. A helper `requireUser()` returns it or throws.
- With Supabase's transaction-mode pooler, create the `postgres` client with `prepare: false`.
- Match state during play is held in the browser. It is saved as `events` at the end of a scenario, and SHOULD also be saved at each phase change.

## 5. Content schema

Everything the engine knows about a card is its kind, cost, tags, stats and conditions. It never reads names or prose. This is what keeps the engine set-agnostic. A set gives the generic kinds its own display names.

The types below are the contract. `packages/schema` implements each one as a Zod schema and exports the TypeScript type with `z.infer`. Length limits are enforced in Zod.

### 5.1 Sets, kinds and tags

```ts
// Generic card kinds. A set relabels them (Section 10 has the Foundations labels).
type CardKind =
  | 'resource'  // MTG land: what you spend
  | 'unit'      // MTG creature: a component or construct
  | 'modifier'  // MTG enchantment: a rule that applies to the whole board
  | 'tool'      // MTG artifact: a pattern or library
  | 'action'    // MTG sorcery: a planned change, e.g. a refactor
  | 'response'  // MTG instant: a reaction during the chaos round
  | 'paradigm'; // MTG planeswalker: an architectural style

type Level = 1 | 2 | 3;              // junior | mid | senior
type Tier = 'common' | 'uncommon' | 'rare' | 'mythic'; // how essential vs advanced

// A capability tag is a kebab-case string, e.g. 'defines-contract'.
// Tags are how cards, requirements and threats connect.
type TagExpr = { allOf?: string[]; anyOf?: string[]; noneOf?: string[] };

interface StatDefinition {
  id: string; label: string; description: string;
  higherIsBetter: boolean;
}

interface SetDefinition {
  id: string;                 // 'foundations'
  prefix: string;             // 'fnd'
  name: string;
  version: string;            // semver
  description: string;
  kindLabels: Partial<Record<CardKind, string>>; // e.g. { unit: 'Construct' }
  budgetLabel: string;        // what the budget is called, e.g. 'Complexity'
  stats: StatDefinition[];    // may be empty
  tags: { id: string; description: string }[]; // every tag the set uses
}

interface Keyword {
  id: string; name: string;
  reminderText: string;       // ≤ 120 chars, shown in italics on cards
  description: string;        // ≤ 600 chars, shown in the codex
}
```

### 5.2 Card

```ts
interface Card {
  id: string;                 // 'fnd.strategy'
  setId: string;
  name: string;               // ≤ 40 chars
  kind: CardKind;
  subtypes: string[];         // 'Behavioral Pattern'
  tier: Tier;
  level: Level;
  cost: number;               // 0–5, paid from the scenario budget

  responsibility: string;     // ONE sentence, ≤ 140 chars. The card's single job.
  rulesText: string;          // ≤ 300 chars, human-readable game effect
  keywords: string[];         // keyword ids

  provides: string[];         // capability tags this card adds to the board
  requires?: TagExpr;         // board must satisfy this before the card can be played
  stats?: Record<string, number>; // keys from SetDefinition.stats
  synergies?: string[];       // card ids, shown in the codex

  flavor: string;             // ≤ 200 chars: a real-world example or war story
  codeExample?: { language: string; code: string }; // ≤ 25 lines
  learnMore?: { title: string; url: string }[];
  art: { scryfallId: string; note?: string }; // note = why this art fits
}
```

### 5.3 Threat

```ts
interface Threat {
  id: string;                 // 'thr.god-class'
  setId: string;
  name: string;
  level: Level;
  description: string;        // ≤ 200 chars: what goes wrong
  realWorld: string;          // ≤ 200 chars: how it shows up in real code
  severity: 1 | 2 | 3;        // integrity lost if it is not mitigated
  mitigatedBy: TagExpr;       // board tags that fully stop it
  partial?: { expr: TagExpr; severityReduction: 1 | 2 }[];
  art: { scryfallId: string; note?: string };
}
```

### 5.4 Scenario

```ts
type Requirement =
  | { id: string; kind: 'capability'; label: string; expr: TagExpr }
  | { id: string; kind: 'stat'; label: string; stat: string; op: '>=' | '<='; value: number }
  | { id: string; kind: 'forbid'; label: string; expr: TagExpr }; // e.g. no God Class

interface Scenario {
  id: string;                 // 'scn.payment-providers'
  setId: string;
  title: string;
  level: Level;
  brief: string;              // ≤ 800 chars: the situation, in plain words
  budget: number;
  pool: string[];             // card ids the player may play (includes decoys)
  startingBoard?: string[];   // card ids already in play
  requirements: Requirement[];
  threats: string[];          // threat ids, shuffled by the seeded RNG
  chaosRounds: number;        // how many threats resolve
  threatVisibility: 'all' | 'next' | 'hidden'; // L1 = all, L3 = hidden
  integrity: number;          // starting system integrity, usually 5
  referenceSolutions: { cards: string[]; note: string }[]; // ≥ 1; must pass
  debrief: string;            // ≤ 1200 chars, shown after the scenario
}
```

### 5.5 Clarification question

```ts
type QuestionAngle =
  | 'why'            // why this card fits here
  | 'tradeoff'       // what it costs or when it is overkill
  | 'failure-mode'   // how it goes wrong
  | 'alternative'    // why not a similar card
  | 'misconception'; // a common wrong belief

interface ClarifyQuestion {
  id: string;                 // 'q.fnd.strategy.001'
  setId: string;
  cardId: string;             // asked after this card is played correctly
  scenarioId?: string;        // if set, only asked in this scenario
  level: Level;
  angle: QuestionAngle;
  prompt: string;             // ≤ 240 chars
  options: {                  // 3–4 options; the UI shuffles their order
    id: 'a' | 'b' | 'c' | 'd';
    text: string;             // ≤ 160 chars
    rationale: string;        // ≤ 200 chars: why it is right or wrong
  }[];
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  source: { author: 'owner' | 'claude'; createdAt: string; reviewed: boolean };
}
```

Validation rules beyond the types: `correctOptionId` exists in `options`; option texts are unique; every tag used appears in `SetDefinition.tags`; each scenario's reference solutions pass when run through the engine (checked in CI); only questions with `reviewed: true` ship.

## 6. Game engine (`packages/engine`)

The engine is a pure function: `(state, event) → state`. Given the same content, seed and events, it always produces the same result. It has no React, no I/O, no `Date.now()` and no `Math.random()`.

### 6.1 Public API

```ts
createGame(input: { mode: 'scenario'; scenario: Scenario; content: ContentBundle; seed: string }): GameState
validate(state: GameState, event: PlayerEvent): { ok: true } | { ok: false; reason: RuleViolation }
apply(state: GameState, event: GameEvent): GameState   // throws on an illegal event; call validate first
evaluate(state: GameState): Evaluation                  // safe to call in any phase
replay(input, events: GameEvent[]): GameState           // createGame + apply each event
boardTags(state: GameState): Set<string>                // union of `provides` on the board
```

`ContentBundle` is the generated set bundle (Section 4.1). The engine depends only on `packages/schema`.

### 6.2 State and events

```ts
interface GameState {
  mode: 'scenario';           // 'match' added in Phase 6
  phase: 'build' | 'chaos' | 'debrief' | 'done';
  scenarioId: string;
  rng: RngState;              // seeded PRNG state, e.g. mulberry32
  budget: { total: number; spent: number };
  board: { instanceId: string; cardId: string }[];
  pool: string[];             // cards still playable
  threatQueue: string[];      // shuffled at createGame
  resolved: ThreatResult[];   // filled during chaos
  integrity: number;
  log: GameEvent[];           // every event applied, in order
}

type PlayerEvent =
  | { type: 'PLAY_CARD'; cardId: string }
  | { type: 'REMOVE_CARD'; instanceId: string } // build phase only; refunds cost
  | { type: 'LOCK_BUILD' }
  | { type: 'RESOLVE_NEXT_THREAT' }             // player advances the chaos round
  | { type: 'FINISH' };

type GameEvent = PlayerEvent; // system events added in Phase 6
```

`RuleViolation` codes: `WRONG_PHASE`, `NOT_IN_POOL`, `OVER_BUDGET`, `REQUIREMENT_UNMET` (the card's `requires` is not satisfied), `NO_THREATS_LEFT`.

### 6.3 Phases (XState v5)

1. **build**: play and remove cards within budget. The requirement checklist updates live. `LOCK_BUILD` moves on.
2. **chaos**: each `RESOLVE_NEXT_THREAT` takes the next threat from the queue. It checks `mitigatedBy`, then `partial`, against the board's tags and subtracts unmitigated severity from integrity. This repeats `chaosRounds` times, or until integrity reaches 0.
3. **debrief**: `evaluate` is final. The web layer shows the results, the reference solutions and clarification questions.
4. **done**: after `FINISH`.

The machine definition is exported so the web app can render it (with Stately's visualizer) as study material.

### 6.4 Evaluation

```ts
interface Evaluation {
  requirements: { id: string; met: boolean }[];
  threats: { threatId: string; outcome: 'mitigated' | 'partial' | 'hit'; integrityLost: number; byCards: string[] }[];
  integrity: number;
  budgetUsed: number;
  passed: boolean;            // all requirements met AND integrity > 0
  score: number;              // 0–100, see below
  contributions: Record<string /*instanceId*/, {
    requirements: string[];   // requirement ids this card helped satisfy
    threats: string[];        // threat ids this card helped mitigate
    dead: boolean;            // contributed to nothing
  }>;
  parComparison: 'under' | 'at' | 'over'; // budget vs cheapest reference solution
}
```

Score = 50 × (requirements met / total) + 35 × (integrity left / starting integrity) + 15 × budget efficiency. Budget efficiency is 1 when spend is at or under par, falling linearly to 0 at the full budget. Weights live in one constant so they can be tuned.

A card *contributes* to a requirement or threat if removing it would change that result. This is computed by re-evaluating without the card. Boards are under 15 cards, so this is cheap. `contributions` drives both the "dead card" feedback and clarification-question triggers (Section 7).

### 6.5 Engine rules for agents

- MUST NOT import anything except `packages/schema`, `xstate` and a small PRNG. No lodash.
- MUST NOT branch on card IDs or names. Behavior comes only from tags, costs, stats and expressions.
- Every `RuleViolation` has a unit test. Every phase transition has a test.
- There is a replay test: random legal event sequences, replayed, give a deep-equal state.
- Every reference solution in `content/` is run through the engine in CI and MUST pass.

## 7. Feedback and learning loop

Feedback comes in four layers, and none of them costs anything to run. The engine judges the build. Pre-written questions check the reasoning behind it. FSRS decides what comes back for review.

| Layer | When | Source | What the player sees |
| --- | --- | --- | --- |
| 1. Rule checks | Live during build | Engine `validate` + `evaluate` | Requirement checklist, budget meter, illegal plays explained ("Strategy requires a contract on the board") |
| 2. Chaos round | After lock | Engine chaos phase | Each threat revealed and resolved: mitigated, partial or hit, naming the cards that stopped it |
| 3. Clarification questions | Debrief | `content/.../questions/` | 1–2 multiple-choice "why" questions about cards that contributed; every option's rationale shown after answering |
| 4. Spaced repetition | Ongoing | FSRS over `review_log` | Review queue of due cards; mastery shown on the card frame |

### 7.1 Clarification question rules

These rules apply in the debrief, after a passed or failed scenario.

1. **Eligible cards** are those with `contributions[...].dead === false`, meaning correct plays only.
2. **Candidate questions** for an eligible card are those with a matching `cardId`. Questions with a matching `scenarioId` rank first. Questions without a `scenarioId` are generic and also qualify.
3. **Within candidates, rank by:** (a) previously answered wrong, (b) the card's FSRS state is due or has low stability, (c) never seen, (d) longest since last seen.
4. **Ask each eligible card with probability `p`**, default 0.35, adjustable in settings from 0 to 1. Cap at 2 questions per scenario, and never repeat one question within 3 days unless it was answered wrong.
5. **Show the question in the debrief panel**, beside the card it is about. The prompt names the card and the requirement or threat it handled. Option order is shuffled.
6. **After an answer**, reveal the correct option and the rationale for *every* option. The player can't advance until they have seen the rationales. Record a row in `question_responses`.
7. **Dead cards get no question.** The debrief shows "This card didn't contribute to any requirement or threat" and the threat or requirement it is usually used for.

If a card has no questions yet, skip it silently. `pnpm content:report` lists cards with fewer than 2 reviewed questions, which is the generation backlog for Section 12.

### 7.2 Spaced repetition (FSRS)

- Ratings: correct question answer → Good (3); wrong → Again (1); codex self-check → the player picks Again, Hard, Good or Easy.
- Playing a card in a scenario does *not* count as a review on its own. Using a card is not the same as explaining it.
- `/review` shows due cards. Each one is shown full-size, then a question if one exists, otherwise a self-rating.
- **Mastery tiers** shown on the card frame, based on FSRS stability: unseen → plain; learning (< 7 days) → bronze edge; known (7–30 days) → silver; mastered (> 30 days) → foil shimmer. The thresholds live in one constant.

## 8. Web app (`apps/web`)

The web app is a thin shell. Content is static and imported at build time. Player data goes through server code. The game runs in the browser on the engine.

### 8.1 Routes

| Route | Purpose | Phase |
| --- | --- | --- |
| `/` | Home: due reviews, last scenario, sets | 1 |
| `/codex` and `/codex/[setId]` | Browse, search and filter cards (TanStack Table): kind, level, tier, keyword, tag | 1 |
| `/cards/[cardId]` | Full card, keywords explained, code example, synergies, threats it counters, art credit | 1 |
| `/scenarios` | Scenario list by set and level, with best score | 2 |
| `/scenarios/[scenarioId]` | Play: brief, pool, board, checklist, then chaos, then debrief | 2–4 |
| `/review` | FSRS review queue | 4 |
| `/progress` | Mastery by set and level; attempt history | 4 |
| `/settings` | Reminder text, question frequency `p`, threat-visibility override | 1 |
| `/about` | Fan Content disclaimer, art credits, how to play | 1 |
| `/auth/callback` | Supabase OAuth callback | 1 |

Unsigned visitors may browse `/codex`, `/cards` and `/about`. Everything else requires sign-in.

### 8.2 Data flow

- **Content:** Server Components import the generated bundle. There are no content fetches at runtime.
- **Reads of player data:** Server Components query through Drizzle for first paint. Client components use TanStack Query with Server Actions as the query and mutation functions.
- **Writes:** Server Actions only (`saveAttempt`, `answerQuestion`, `recordReview`, `updateSettings`). Each starts with `requireUser()` and validates input with Zod.
- **Game:** a `useGame(scenario, seed)` hook holds `GameState`. It calls `validate` and then `apply`, and saves events at phase changes.

### 8.3 UI components (`packages/ui`)

- `<Card>` in three sizes: `thumb` (grid), `full` (board and hand), `detail` (card page). It shows name, cost, kind label, subtypes, art, responsibility, rules text with keyword reminder text (toggleable), stats, flavor, artist credit and mastery treatment.
- `<Board>`, `<Pool>`, `<RequirementChecklist>`, `<BudgetMeter>`, `<ThreatReveal>`, `<DebriefPanel>`, `<ClarifyQuestion>`.
- Every component has a Storybook story. Components take plain props and never import the engine or the database.
- **The card frame is original:** no MTG frame, mana symbols, set symbols or logos. A dark-fantasy look comes from color, type and texture. Color by kind, e.g. units in iron grey, modifiers in violet, tools in bronze, actions in teal, responses in crimson, paradigms in gold.

### 8.4 Art pipeline (Scryfall)

1. Each card and threat names one `art.scryfallId`, chosen by hand (WP-04). The `note` says why the art fits.
2. `pnpm content:art` fetches `GET https://api.scryfall.com/cards/{id}` **only for IDs missing from `art-manifest.json`**. It requests one card at a time with a delay between requests, sends the request headers Scryfall asks for, and follows Scryfall's published API guidelines (read the API docs before implementing).
3. For each card it stores `{ artCropUrl, artist, mtgCardName, mtgSet }`. For double-faced cards, `image_uris` sits on `card_faces[0]`. Cards with a placeholder or missing scan fail the script with a clear message.
4. The manifest is committed, so builds and CI never call Scryfall.
5. Images load from Scryfall's image CDN (`cards.scryfall.io`) via `next/image` with a `remotePatterns` entry. There is a neutral textured placeholder if loading fails.

### 8.5 Fan Content compliance (MUST)

- The footer and `/about` show the Wizards Fan Content Policy notice: unofficial Fan Content, not approved or endorsed by Wizards, portions of the materials are property of Wizards of the Coast, © Wizards of the Coast LLC. Copy the exact wording from the current policy page.
- Every displayed artwork credits the artist ("Illus. {artist}"). `/about` lists all artists, with the MTG card each artwork comes from.
- The app stays free, with no paywall or ads gating content.
- Art crops only. Never show full MTG card scans.

### 8.6 Visual identity: "the Codex"

The app should feel like an engineer's grimoire on a tabletop, not a SaaS dashboard. Generic AI-built apps look alike because they ship library defaults unchanged: zinc grays, one blue accent, Inter, rounded gray cards and soft shadows. We keep the libraries for *behavior and accessibility* and replace every visual default with our own tokens.

**Direction**

| Element | Generic default (avoid) | Arcane Architecture |
| --- | --- | --- |
| Palette | Zinc or slate grays, blue accent | Warm near-black ink, umber surfaces, parchment text, tarnished-gold accent. Each card kind gets its own "school" color: iron, violet, bronze, teal, crimson, gold |
| Type | Inter everywhere | Display: **Fraunces** (a characterful variable serif) for card names and headings. UI: **IBM Plex Sans**. Code: **IBM Plex Mono**. All are open-licensed |
| Surfaces | Flat rounded cards with drop shadows | Engraved double-rule borders, SVG corner ornaments, faint paper or stone grain; corners squared or slightly clipped, not `rounded-xl` |
| Layout | Sidebar + grid of tiles | The scenario screen is a **tabletop** (board, pool, threat deck). The codex is a **two-page spread** on wide screens: card on the left, explanation on the right |
| Icons | Generic icon set for everything | One original SVG glyph per card kind and per keyword. Lucide only for utility actions (search, close, settings) |
| Motion | Fades and slides on everything | A few meaningful moments: a card settling into the board, a threat striking (shake plus integrity loss), a foil shimmer on mastery. All gated by `prefers-reduced-motion` |
| The card | — | Original frame: art window on top, a cost **sigil** (not a mana circle), a kind glyph, a ribbon holding the one-line responsibility, rules text, a flavor line, and the artist credit at the foot |

**Accessibility guardrails (MUST)**

- WCAG 2.2 AA. Text at least 4.5:1 contrast; large text and UI boundaries at least 3:1. A CI script checks every foreground/background token pair.
- Color never carries meaning alone: each kind shows its glyph and label; each threat outcome shows an icon and a word.
- Visible focus: a 2 px gold outline with offset, on every interactive element, including cards on the board.
- Body text at least 16 px; card rules text at least 13 px at `full` size; Fraunces used only at 20 px and above.
- Texture and ornaments are decorative (`aria-hidden`) and never sit behind body text at a strength that drops contrast.
- Full keyboard play (WP-09), and an optional "plain" mode in settings that removes texture and motion.

**How it gets built.** WP-05 starts with a **visual identity spike**. It produces:

- `packages/ui/src/tokens.css`, with colors in OKLCH, plus type scale, spacing, borders and motion durations;
- the card frame in all three sizes;
- one sample screen of the tabletop;
- a Storybook "Identity" page showing all of the above.

The owner approves the spike before WP-07 starts. Optionally, the owner sketches the frame in Figma first, and the spike copies its tokens. Afterward, every component uses tokens only: a lint rule fails on raw hex values and on Tailwind's default color classes (`zinc-*`, `slate-*`, `gray-*`).

## 9. Roadmap and work packages

v1 is Phases 0–4: 14 work packages that end in a playable Foundations set with chaos rounds, clarification questions and spaced repetition. After WP-02, the engine track (WP-08, WP-11) and the UI track (WP-05) can run in parallel.

1. **Phase 0: Foundations.** WP-01 to WP-04. Gate: `pnpm build` and `pnpm test` pass in CI; the Foundations content validates.
2. **Phase 1: Codex.** WP-05 to WP-07. Gate: sign in, browse all cards with art, open any card page.
3. **Phase 2: Scenarios.** WP-08 to WP-10. Gate: all 3 starter scenarios playable; attempts saved; reference solutions pass.
4. **Phase 3: Chaos round.** WP-11 and WP-12. Gate: threats resolve visibly; failed builds show which threat hit and why.
5. **Phase 4: Learning loop.** WP-13 and WP-14. Gate: questions appear per Section 7.1; the review queue works; mastery shows on cards.

**Every work package MUST:** include tests; pass `pnpm lint typecheck test build`; add or update a README in each package it touches; add an ADR if it makes a decision not covered in Section 2; leave out-of-scope items alone.

### WP-01 Repo scaffold

- **Depends on:** none.
- **Deliver:** a pnpm workspace with `apps/web` (Next.js App Router, TS strict), `packages/{schema,engine,content-build,ui}` as empty packages with build and test scripts, and `turbo.json` with `build`, `test`, `lint` and `typecheck` pipelines. Also: shared `tsconfig.base.json`, ESLint and Prettier, a GitHub Actions CI workflow, `docs/adr/` with ADRs 001–018 from Section 2, a root README explaining the layout, and the agent kit from Section 14 (CLAUDE.md, .claude/settings.json, .claude/rules/, the two skills in 15.5, the PR template) if it isn't already committed.
- **Accept when:** a fresh clone runs `pnpm i && pnpm build && pnpm test` successfully. An ESLint rule (`no-restricted-imports` or `eslint-plugin-boundaries`) fails if `packages/engine` imports `react`, `next` or any `apps/*` path.
- **Out of scope:** UI, database, auth.

### WP-02 Schema package

- **Depends on:** WP-01.
- **Deliver:** Zod schemas and inferred types for every type in Section 5, plus `validateSet(files)`. It returns typed errors with file path and field, including cross-reference checks.
- **Accept when:** tests cover a valid fixture set plus at least one failing fixture per validation rule. 100% line coverage.
- **Out of scope:** reading from disk (that belongs to content-build).

### WP-03 Content build and art pipeline

- **Depends on:** WP-02.
- **Deliver:** CLI scripts `content:validate`, `content:build`, `content:art` and `content:report`, plus content:prompt (Sections 4.1, 7.1, 8.4, 12.1), plus a pre-commit hook (lefthook or husky) that runs `content:validate`.
- **Accept when:** a broken card fails with a readable error naming the file and field. `content:art` is idempotent: running it twice makes no second round of requests. Bundles include `contentVersion`.
- **Out of scope:** writing content.

### WP-04 Foundations content

- **Depends on:** WP-02 (can start beside WP-03).
- **Deliver:** every card, keyword, tag, threat and scenario in Section 10 as JSON, and the questions in Section 11 converted to JSON. For each card and threat, pick a Scryfall art crop and write a one-line `note`. Present all art picks to the owner as a table for approval before committing.
- **Accept when:** `content:validate` passes and every reference solution passes the engine (once WP-08 lands).
- **Out of scope:** new concepts not listed in Section 10.

### WP-05 Card and UI components

- **Depends on:** WP-02.
- **Deliver:** `packages/ui` with Storybook, `<Card>` in three sizes, and the original frame design per kind (Section 8.3), keyword reminder text, the art credit and the 4 mastery treatments.
- **Accept when:** Storybook shows every Foundations card in every size. There are axe accessibility checks with no violations, and text contrast is at least 4.5:1.
- **Out of scope:** game board components (WP-09).

### WP-06 Web shell, auth, database

- **Depends on:** WP-01.
- **Deliver:** the Next.js layout and navigation, Supabase Auth with GitHub OAuth, the Drizzle setup with the `profiles` table and migrations, `requireUser()`, the `/settings`, `/about` and `/auth/callback` routes, the footer disclaimer, an `.env.example`, `supabase init` for the local database stack, and the `db:generate`, `db:migrate` and `db:migrate:prod` scripts (Section 14.1).
- **Accept when:** sign in and out works locally and on a Vercel preview. A Playwright test covers the signed-out redirect.
- **Out of scope:** other tables (added by the packages that need them).

### WP-07 Codex pages

- **Depends on:** WP-03, WP-05, WP-06.
- **Deliver:** `/`, `/codex`, `/codex/[setId]` and `/cards/[cardId]` per Section 8.1, with search and filters in TanStack Table.
- **Accept when:** every card page renders statically. Filters combine (AND). A Playwright test opens a card from search.

### WP-08 Engine core: build phase and evaluation

- **Depends on:** WP-02.
- **Deliver:** `createGame`, `validate`, `apply`, `evaluate`, `replay` and `boardTags`, plus the XState machine with the build, debrief and done phases (chaos is stubbed), the seeded PRNG and the contribution analysis (Section 6).
- **Accept when:** the rules in Section 6.5 are met; there is a test per `RuleViolation`; the replay property test runs 1,000 cases; there is ≥95% coverage; and a CI step runs every reference solution.
- **Out of scope:** the chaos phase (WP-11) and match mode.

### WP-09 Scenario play UI

- **Depends on:** WP-05, WP-07, WP-08.
- **Deliver:** `/scenarios`, `/scenarios/[id]`, the `useGame` hook, `<Board>`, `<Pool>`, `<RequirementChecklist>`, `<BudgetMeter>`, illegal-play messages, and a debrief with score, per-card contributions, dead cards, reference solutions and the scenario `debrief` text.
- **Accept when:** a Playwright test plays `scn.payment-providers` to a pass. Keyboard-only play works.

### WP-10 Attempt persistence

- **Depends on:** WP-06, WP-09.
- **Deliver:** the `scenario_attempts` table and migration, `saveAttempt`, the best score shown on `/scenarios`, and a replay link that rebuilds a past attempt from its events.
- **Accept when:** a replayed attempt's evaluation equals the stored `result`.

### WP-11 Engine chaos phase

- **Depends on:** WP-08.
- **Deliver:** the chaos phase, threat shuffling from the seed, full and partial mitigation, integrity loss, early end at 0, and `threatVisibility`.
- **Accept when:** each mitigation path is tested and the same seed gives the same threat order.

### WP-12 Chaos round UI

- **Depends on:** WP-09, WP-11.
- **Deliver:** `<ThreatReveal>`, with a short reveal animation (reduced-motion respected), and the outcome naming the cards that stopped each threat or the missing capability.
- **Accept when:** a Playwright test runs a deliberately weak build and sees a "hit" result with an explanation.

### WP-13 Clarification questions

- **Depends on:** WP-04, WP-10, WP-12.
- **Deliver:** question selection exactly per Section 7.1, as a pure, unit-tested function `selectQuestions(evaluation, history, settings, rng)`. Also `<ClarifyQuestion>` in the debrief, the `question_responses` table and `answerQuestion`.
- **Accept when:** unit tests cover each ranking rule, the cap and the 3-day cooldown. Rationales are shown for all options before the player can continue.

### WP-14 Spaced repetition and mastery

- **Depends on:** WP-13.
- **Deliver:** `ts-fsrs` integration, the `card_mastery` and `review_log` tables, `recordReview`, `/review`, `/progress`, and mastery treatments wired into `<Card>`.
- **Accept when:** the rating mapping follows Section 7.2, and a card answered wrong reappears as due the same day.

## 10. Foundations set v1

Foundations covers OOP, SOLID and seven design patterns in 22 cards, 11 threats and 3 scenarios. It is small on purpose, so the schema and engine get tested on familiar material first.

**Set definition:** `id: foundations`, `prefix: fnd`, `budgetLabel: Complexity`, no stats. Kind labels: `unit` → Construct, `modifier` → Principle, `tool` → Pattern, `action` → Refactor, `paradigm` → Paradigm. Foundations has no `resource` or `response` cards; responses arrive with the System Design set.

### 10.1 Tags

| Tag | Meaning |
| --- | --- |
| `encapsulates-state` | Data and the behavior on it live together |
| `defines-contract` | A contract exists that other code can depend on |
| `shares-implementation` | Code is reused through a parent class |
| `hides-internals` | Internal state is not reachable from outside |
| `splits-responsibility` | Each class has one reason to change |
| `extensible-variants` | New variants are added without editing existing code |
| `polymorphic-dispatch` | Behavior is chosen by type, not by `if`/`switch` |
| `substitutable-subtypes` | Subtypes keep their parent's promises |
| `segregated-interfaces` | Contracts are small and focused |
| `depends-on-abstraction` | High-level code depends on contracts, not concrete classes |
| `decoupled-construction` | Creation of concrete classes happens in one place |
| `injectable-dependencies` | Dependencies are passed in, so they can be replaced |
| `decoupled-notification` | A sender doesn't know who receives its events |
| `adapts-interface` | A foreign interface is translated at one boundary |
| `composes-behavior` | Behavior comes from combining objects |
| `simplifies-subsystem` | One entry point hides a multi-step subsystem |

### 10.2 Keywords

| Keyword | Reminder text |
| --- | --- |
| Contract-Bound | *Needs a contract (an Interface or Abstract Class) on the board.* |
| Swappable | *Implementations can be exchanged without changing callers.* |
| Wrapper | *Works by wrapping another object and keeping its interface.* |
| Boundary | *Marks the edge between your code and code you don't control.* |
| Behavior-Preserving | *Changes the structure without changing what the code does.* |

### 10.3 Cards

| ID | Name | Kind | Lvl | Tier | Cost | Responsibility | Provides | Requires (anyOf) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `fnd.class` | Class | Construct | 1 | common | 1 | Bundles data with the behavior that works on it. | encapsulates-state | — |
| `fnd.interface` | Interface | Construct | 1 | common | 1 | Says what something can do without saying how. | defines-contract | — |
| `fnd.abstract-class` | Abstract Class | Construct | 1 | uncommon | 2 | Shares part of an implementation and makes subclasses finish the rest. | defines-contract, shares-implementation | — |
| `fnd.inheritance` | Inheritance | Construct | 1 | common | 1 | Lets a class reuse and extend a parent class's behavior. | shares-implementation | encapsulates-state |
| `fnd.module` | Module | Construct | 1 | common | 1 | Groups related code behind a small public surface. | hides-internals | — |
| `fnd.encapsulation` | Encapsulation | Principle | 1 | common | 1 | Keeps state private and exposes behavior instead. | hides-internals | encapsulates-state |
| `fnd.srp` | Single Responsibility | Principle | 1 | common | 1 | Gives each class exactly one reason to change. | splits-responsibility | encapsulates-state |
| `fnd.ocp` | Open/Closed | Principle | 2 | uncommon | 2 | Adds behavior by adding code, not by editing working code. | extensible-variants | defines-contract |
| `fnd.lsp` | Liskov Substitution | Principle | 2 | uncommon | 2 | Makes a subtype work anywhere its parent type is expected. | substitutable-subtypes | defines-contract |
| `fnd.isp` | Interface Segregation | Principle | 2 | uncommon | 1 | Keeps callers from depending on methods they don't use. | segregated-interfaces | defines-contract |
| `fnd.dip` | Dependency Inversion | Principle | 2 | rare | 2 | Makes high-level code depend on abstractions, not details. | depends-on-abstraction | defines-contract |
| `fnd.strategy` | Strategy | Pattern | 1 | common | 2 | Swaps one algorithm for another behind a shared interface. | polymorphic-dispatch, extensible-variants | defines-contract |
| `fnd.adapter` | Adapter | Pattern | 1 | common | 1 | Wraps an incompatible interface so it fits the one you expect. | adapts-interface | defines-contract |
| `fnd.facade` | Facade | Pattern | 1 | common | 1 | Puts one simple entry point in front of a complex subsystem. | simplifies-subsystem, hides-internals | — |
| `fnd.factory-method` | Factory Method | Pattern | 2 | uncommon | 2 | Lets one place decide which concrete class gets created. | decoupled-construction | defines-contract |
| `fnd.observer` | Observer | Pattern | 2 | uncommon | 2 | Notifies subscribers of changes without knowing who they are. | decoupled-notification, extensible-variants | defines-contract |
| `fnd.decorator` | Decorator | Pattern | 2 | uncommon | 2 | Adds behavior by wrapping an object instead of subclassing it. | composes-behavior | defines-contract |
| `fnd.dependency-injection` | Dependency Injection | Pattern | 2 | uncommon | 2 | Passes dependencies in instead of creating them inside. | injectable-dependencies, decoupled-construction | defines-contract |
| `fnd.extract-class` | Extract Class | Refactor | 1 | common | 1 | Splits a class doing two jobs into two focused classes. | splits-responsibility | encapsulates-state |
| `fnd.extract-interface` | Extract Interface | Refactor | 1 | common | 1 | Pulls a contract out of a concrete class so others can depend on it. | defines-contract | encapsulates-state |
| `fnd.replace-conditional` | Replace Conditional with Polymorphism | Refactor | 2 | uncommon | 2 | Turns a type switch into classes that each handle their own case. | polymorphic-dispatch | defines-contract |
| `fnd.composition` | Composition over Inheritance | Paradigm | 2 | rare | 3 | Builds behavior by combining small objects instead of extending classes. | composes-behavior | — |

WP-04 writes `rulesText`, `flavor`, keywords, `synergies` and a TypeScript `codeExample` (≤ 25 lines) for each card. Flavor SHOULD be a real incident or a recognizable everyday situation, not a joke.

### 10.4 Threats

| ID | Name | Lvl | Severity | What goes wrong | Mitigated by (anyOf) | Partial |
| --- | --- | --- | --- | --- | --- | --- |
| `thr.god-class` | God Class | 1 | 2 | One class does everything; any change can break something unrelated. | splits-responsibility | — |
| `thr.conditional-sprawl` | Conditional Sprawl | 1 | 2 | The same type `switch` appears in many places and grows with each case. | polymorphic-dispatch | — |
| `thr.new-variant` | New Variant Request | 1 | 2 | Product asks for "one more kind" of something that already exists. | extensible-variants | polymorphic-dispatch: −1 |
| `thr.incompatible-api` | Incompatible Vendor API | 1 | 1 | A third-party SDK's shape doesn't match the interface your code expects. | adapts-interface | — |
| `thr.leaky-internals` | Leaky Internals | 1 | 1 | Callers reach into another class's state and come to depend on it. | hides-internals | — |
| `thr.tangled-subsystem` | Tangled Subsystem | 1 | 1 | Callers must coordinate five classes in the right order to do one thing. | simplifies-subsystem | — |
| `thr.tight-coupling` | Tight Coupling | 2 | 2 | High-level code calls concrete classes directly, so changes below ripple up. | depends-on-abstraction, injectable-dependencies | decoupled-notification: −1 |
| `thr.untestable-dependency` | Untestable Dependency | 2 | 2 | A class builds its own database client, so tests hit the real database. | injectable-dependencies | decoupled-construction: −1 |
| `thr.subclass-explosion` | Subclass Explosion | 2 | 2 | Every combination of features needs its own subclass. | composes-behavior | — |
| `thr.fragile-base-class` | Fragile Base Class | 2 | 3 | A change to a parent class quietly breaks its subclasses. | composes-behavior | substitutable-subtypes: −1 |
| `thr.fat-interface` | Fat Interface | 2 | 1 | Implementers must stub out methods they can't support. | segregated-interfaces | — |

### 10.5 Starter scenarios

| ID | Level | Brief (short) | Budget | Requirements | Threats (rounds, visibility) | Reference solution (cost) |
| --- | --- | --- | --- | --- | --- | --- |
| `scn.payment-providers` | 1 | Checkout handles card payments in a `switch`. PayPal (a callback-based SDK) comes next month; crypto after that. Starting board: Class. | 5 | New methods need no checkout edits (`extensible-variants`); PayPal's SDK fits our interface (`adapts-interface`) | new-variant, conditional-sprawl, incompatible-api (3, all) | Interface + Strategy + Adapter (4) |
| `scn.testable-orders` | 2 | `OrderService` creates its own DB client and email sender, and also formats invoices. Tests hit the real database. Starting board: Class. | 7 | Tests can swap in fakes (`injectable-dependencies`); depends on contracts (`depends-on-abstraction`) | untestable-dependency, tight-coupling, god-class (3, next) | Interface + Dependency Inversion + Dependency Injection + Extract Class (6) |
| `scn.shipping-fanout` | 2 | When an order ships, shipping code emails the customer, updates analytics and pings the warehouse. SMS and Slack are next quarter. Starting board: Class. | 6 | Shipping doesn't know its listeners (`decoupled-notification`); new listeners need no shipping edits (`extensible-variants`) | new-variant, tight-coupling, god-class (3, next) | Interface + Observer + Dependency Inversion + Single Responsibility (6) |

Decoys belong in every pool: cards that look relevant but don't contribute, such as Inheritance, Abstract Class, Facade and Factory Method. The full pool for each scenario is the reference solution plus 4–5 decoys.

Example file `content/sets/foundations/scenarios/scn.payment-providers.json`:

```json
{
  "id": "scn.payment-providers",
  "setId": "foundations",
  "title": "One More Payment Method",
  "level": 1,
  "brief": "Checkout handles card payments inside a switch on paymentType. Next month we add PayPal, whose SDK uses callbacks while our code uses Promises. Crypto is on the roadmap after that. Build a design where adding a payment method doesn't mean editing checkout.",
  "budget": 5,
  "pool": ["fnd.interface", "fnd.strategy", "fnd.adapter", "fnd.inheritance", "fnd.abstract-class", "fnd.facade", "fnd.replace-conditional", "fnd.factory-method"],
  "startingBoard": ["fnd.class"],
  "requirements": [
    { "id": "r1", "kind": "capability", "label": "Adding a payment method needs no edits to checkout", "expr": { "allOf": ["extensible-variants"] } },
    { "id": "r2", "kind": "capability", "label": "PayPal's callback SDK fits our Promise-based interface", "expr": { "allOf": ["adapts-interface"] } }
  ],
  "threats": ["thr.new-variant", "thr.conditional-sprawl", "thr.incompatible-api"],
  "chaosRounds": 3,
  "threatVisibility": "all",
  "integrity": 5,
  "referenceSolutions": [
    { "cards": ["fnd.interface", "fnd.strategy", "fnd.adapter"], "note": "PaymentMethod interface; one Strategy class per provider; PayPal wrapped in an Adapter that returns Promises." }
  ],
  "debrief": "Strategy turns each payment type into its own class behind one PaymentMethod interface, so checkout calls method.pay() and never asks which kind it is. Adapter keeps PayPal's callback style at one boundary. Inheritance looks tempting, but a base PaymentProvider class couples every provider to shared code they don't all need."
}
```

**Art direction for WP-04:** prefer moody, atmospheric art crops without readable text. Constructs suit forges, scaffolds and stonework. Principles suit runes, oaths and sigils. Patterns suit mechanisms, mirrors and gates. Refactors suit transformation and craft. Threats suit decay, swarms and collapse. Avoid art that centers on a single recognizable MTG character.

## 11. Starter question bank

There are 16 reviewed questions covering 15 of the 22 Foundations cards. WP-04 converts each to JSON under `questions/<card-id>.json`, with `source: { author: "claude", createdAt: "2026-11-30", reviewed: true }` once the owner has read them. ✓ marks the correct option. The UI shuffles option order.

**q.fnd.strategy.001** · Strategy · L1 · why · `scn.payment-providers` You played Strategy to support a new payment method. What made it the right fit?

- a. It speeds up payments by picking the fastest provider. — *Strategy organizes code; it says nothing about performance.*
- b. ✓ Each provider is its own class behind one interface, so adding a provider doesn't change checkout. — *Right: new behavior arrives as a new class, not an edit.*
- c. It lets one class inherit from every provider at once. — *That is multiple inheritance, which Strategy avoids.*
- d. It removes the need for an interface. — *Strategy depends on one; that's why it is Contract-Bound.*

**q.fnd.strategy.002** · Strategy · L1 · tradeoff When is Strategy overkill?

- a. When behaviors must be swapped at runtime. — *That is exactly what Strategy is for.*
- b. When you want to unit test each variant alone. — *Strategy makes that easier, not harder.*
- c. ✓ When there is one behavior and no realistic second one coming. — *Right: an interface plus classes for a single case is extra complexity you don't need yet.*
- d. When the variants share an interface. — *That's the precondition, not a reason to skip it.*

**q.fnd.adapter.001** · Adapter · L1 · why · `scn.payment-providers` PayPal's SDK uses callbacks, but your code expects Promises. Why wrap it in an Adapter instead of changing your code?

- a. ✓ The vendor's shape stays at one boundary, so the rest of your code and tests don't change. — *Right: one translation point; everything else keeps its own interface.*
- b. It lets you edit the vendor's source code. — *You wrap the SDK; you don't modify it.*
- c. It removes your dependency on the vendor. — *You still depend on it, but in one place. A new vendor means a new adapter.*
- d. Adapters make SDK calls faster. — *They add a thin layer; speed is not the point.*

**q.fnd.observer.001** · Observer · L2 · failure-mode · `scn.shipping-fanout` What is a common way Observer goes wrong?

- a. The subject must know every concrete subscriber class. — *Avoiding that is the whole point of Observer.*
- b. It can only notify one subscriber at a time. — *It notifies any number of subscribers.*
- c. Subscribers must inherit from the subject. — *They implement a listener contract; no inheritance needed.*
- d. ✓ Subscribers that are never unsubscribed keep firing and keep objects in memory. — *Right: forgotten listeners cause leaks and surprise side effects.*

**q.fnd.factory-method.001** · Factory Method · L2 · alternative Why use Factory Method instead of calling `new PdfReport()` directly?

- a. `new` is slow in most languages. — *Construction speed isn't the concern.*
- b. ✓ Callers depend on the creator, so which class gets built can change in one place. — *Right: creation decisions are centralized.*
- c. It guarantees only one instance exists. — *That's Singleton, a different pattern.*
- d. It removes the need for constructors. — *The concrete classes still have constructors.*

**q.fnd.decorator.001** · Decorator · L2 · alternative You need logging, caching and retries on a data client, in any combination. Why Decorator instead of subclasses?

- a. Decorators run faster than subclasses. — *Performance isn't the difference.*
- b. Decorators add new methods to the client's interface. — *They keep the same interface; that's why they stack.*
- c. ✓ Three wrappers cover every combination, instead of one subclass per combination. — *Right: wrappers compose; subclasses multiply.*
- d. Subclasses can't override methods. — *They can; the problem is how many you'd need.*

**q.fnd.facade.001** · Facade · L1 · failure-mode What is the main risk of a Facade?

- a. ✓ It slowly becomes a God Class as every new need gets added to it. — *Right: keep it thin and pointed at one use case.*
- b. It makes the subsystem's internals public. — *It does the opposite.*
- c. It requires rewriting the subsystem. — *It sits in front of the subsystem unchanged.*
- d. Callers can never reach the subsystem directly again. — *A facade simplifies access; it doesn't have to block it.*

**q.fnd.dependency-injection.001** · Dependency Injection · L2 · why · `scn.testable-orders` Why does Dependency Injection make `OrderService` easier to test?

- a. It removes `OrderService`'s dependencies. — *They still exist; they're passed in instead of created inside.*
- b. ✓ A test can pass in a fake, like an in-memory repository, instead of the real database. — *Right: the test controls what the class talks to.*
- c. It makes tests run in parallel. — *Unrelated to how dependencies are supplied.*
- d. It requires a DI framework, which ships with test tools. — *Constructor parameters are DI; no framework needed.*

**q.fnd.srp.001** · Single Responsibility · L1 · why `UserService` validates input, saves to the database and sends welcome emails. What does SRP say?

- a. It's fine, because all three are about users. — *Same noun isn't the same responsibility.*
- b. It should be one function instead of a class. — *That changes the shape, not the number of jobs.*
- c. It needs more methods. — *More methods would add jobs, not split them.*
- d. ✓ It has three reasons to change, so split them apart. — *Right: validation, storage and email each change for different reasons.*

**q.fnd.ocp.001** · Open/Closed · L2 · why Which change best follows the Open/Closed Principle?

- a. Adding `case 'crypto':` to the payment switch. — *That edits working code for every new method.*
- b. ✓ Adding `CryptoPayment` as a new class implementing `PaymentMethod`. — *Right: extended by addition, existing code untouched.*
- c. Adding an `isCrypto` flag to the card payment class. — *Flags grow into hidden switches.*
- d. Copying `CardPayment` and renaming it. — *Duplication, and it still needs wiring changes.*

**q.fnd.lsp.001** · Liskov Substitution · L2 · misconception `Square extends Rectangle`, and setting the width also sets the height. Code that sets width 4 and height 5 and expects area 20 breaks. Which principle is violated?

- a. Single Responsibility. — *Square has one job; the problem is broken promises.*
- b. Interface Segregation. — *The interface isn't too big.*
- c. ✓ Liskov Substitution. — *Right: Square can't stand in for Rectangle without surprising callers.*
- d. Open/Closed. — *Nothing here is about extending by addition.*

**q.fnd.isp.001** · Interface Segregation · L2 · alternative A `Device` interface has `print()`, `scan()` and `fax()`. A basic printer throws on `scan()` and `fax()`. What's the best fix?

- a. Leave those methods empty. — *Callers still believe it can scan.*
- b. Add `canScan()` checks wherever it's used. — *That pushes the problem onto every caller.*
- c. Turn `Device` into an abstract class. — *Same fat contract, different keyword.*
- d. ✓ Split it into `Printer`, `Scanner` and `Fax`, and implement only what's supported. — *Right: small contracts that each mean something.*

**q.fnd.dip.001** · Dependency Inversion · L2 · why Why does Dependency Inversion need a contract (Interface) on the board first?

- a. ✓ High-level code must depend on an abstraction, and without one there's only the concrete class. — *Right: the interface is what both sides point at.*
- b. Interfaces make method calls faster. — *Speed isn't the reason.*
- c. The interface stores the dependency at runtime. — *An interface holds no state.*
- d. DIP only applies to classes without fields. — *It applies to any dependency between layers.*

**q.fnd.composition.001** · Composition over Inheritance · L2 · why Why does composition counter the Fragile Base Class threat?

- a. Composition forbids all inheritance. — *It prefers composition; inheritance is still fine for a true is-a relationship.*
- b. ✓ Behavior comes from small objects you hold, so a change in one doesn't ripple down a hierarchy. — *Right: no parent class to break.*
- c. Composed objects can't have bugs. — *They can; the bugs just stay contained.*
- d. It makes every class immutable. — *Immutability is a separate choice.*

**q.fnd.extract-class.001** · Extract Class · L1 · failure-mode · `scn.testable-orders` After extracting `InvoiceFormatter` from `OrderService`, what should you check?

- a. That both classes have the same number of methods. — *Method counts don't measure responsibility.*
- b. That `OrderService` was deleted. — *It usually stays, now focused on orders.*
- c. ✓ That each class has one clear job and the existing tests still pass. — *Right: a refactor changes structure, not behavior.*
- d. That all fields are now public so the classes can share them. — *That trades one problem for Leaky Internals.*

**q.fnd.interface.001** · Interface · L1 · misconception What does an Interface give you that a concrete class doesn't?

- a. Shared implementation code. — *That's an abstract class in most languages.*
- b. Private state. — *Interfaces hold no state.*
- c. ✓ A contract other code can depend on without depending on any one implementation. — *Right: callers know what, not how.*
- d. Faster method calls. — *Speed isn't what interfaces are for.*

Cards without questions yet: Class, Abstract Class, Inheritance, Module, Encapsulation, Extract Interface, Replace Conditional with Polymorphism. Each card needs at least 2 questions, so generating these is the first job for Section 12.

## 12. Generating more questions

New questions are written by prompting Claude by hand, reviewing the output and committing it. There is no API call in the app. One batch of 4 questions takes about 5 minutes end to end.

### 12.1 Workflow

1. Run `pnpm content:report` to see which cards have fewer than 2 reviewed questions, and which angles each card is missing.
2. Run `pnpm content:prompt <card-id> [--scenario <scenario-id>] [--count 4]`. It prints the prompt below with the card's JSON, its threats, the scenario (if given) and the existing questions already filled in. Copy it.
3. Paste it into a Claude chat and get back a JSON array.
4. Save the result to `content/sets/<set>/questions/<card-id>.json`, appending to the existing array. Give new IDs the next free number (`q.fnd.adapter.002`, `.003`, …).
5. Read every question against the review checklist (12.3). Fix or delete weak ones. Set `reviewed: true` on the ones you keep.
6. Run `pnpm content:validate`, then commit with the message `content(<set>): questions for <card-id>`, then push. CI validates again.

WP-03 builds `content:prompt` and `content:report`. Until then, fill in the template by hand.

### 12.2 Prompt template

```markdown
You are writing multiple-choice "clarification questions" for a card game that teaches software engineering.
A question appears right after a player makes a CORRECT play with the card below. It checks that they
understand WHY the card works, not just that they recognized a pattern.

## The card
{{card_json}}

## Threats this card helps against
{{threats_json}}

## Scenario (optional; if present, set scenarioId and make the prompt specific to it)
{{scenario_json_or_NONE}}

## Existing questions for this card (do not duplicate their angle or idea)
{{existing_questions_json}}

## Write {{count}} new questions
- Spread across angles: why, tradeoff, failure-mode, alternative, misconception. Prefer angles missing above.
- Level: {{level}} (1 = junior, 2 = mid, 3 = senior). Match vocabulary and depth to the level.
- Prompt: at most 240 characters, plain language, one question only. Name the card. A short code identifier is fine.
- 4 options (3 allowed if a 4th would be filler), each at most 160 characters, with similar length and grammar.
- Exactly one correct option. It must be unambiguously correct to a senior engineer.
- Wrong options are REAL misconceptions or near-misses a learner might believe, never jokes or obvious nonsense.
- No "all of the above", "none of the above" or trick wording. No negatives like "which is NOT".
- Every option gets a rationale of at most 200 characters explaining why it is right or wrong.
  The correct option's rationale starts with "Right:".
- Vary which letter is correct.
- Only use facts that are standard and uncontroversial. If a claim depends on the language, say which.

## Output
Return ONLY a JSON array of objects matching this TypeScript type, with no prose and no code fences:

{
  id: string;              // "q.{{set_prefix}}.{{card_slug}}.NNN", starting at {{next_number}}
  setId: "{{set_id}}";
  cardId: "{{card_id}}";
  scenarioId?: string;
  level: 1 | 2 | 3;
  angle: "why" | "tradeoff" | "failure-mode" | "alternative" | "misconception";
  prompt: string;
  options: { id: "a" | "b" | "c" | "d"; text: string; rationale: string }[];
  correctOptionId: "a" | "b" | "c" | "d";
  source: { author: "claude"; createdAt: "{{today}}"; reviewed: false };
}
```

### 12.3 Review checklist (before setting `reviewed: true`)

- [ ] I could answer it, and I agree with the answer.
- [ ] The wrong options are things a real learner might believe.
- [ ] Exactly one option is correct; none is "partly right" in a way that could be argued.
- [ ] It tests understanding (why, when, what breaks), not recall of a definition.
- [ ] It doesn't repeat an existing question's idea.
- [ ] It's tied to this card. If it names a scenario, it matches that scenario's brief.
- [ ] Rationales teach something, not just "wrong".

The same loop (report → prompt → review → validate → commit) SHOULD later be used for new cards, threats and scenarios, each with its own template in `docs/prompts/`.

## 13. Stretch goals and open questions

The stretch goals below are out of scope for v1. The v1 design leaves a clean place for each, so none of them requires reworking the engine.

| Stretch goal | What it adds | Hook already in v1 |
| --- | --- | --- |
| LLM grader | Free-text "explain your play" graded against a rubric, with follow-up questions. Estimated at about $0.05 per scenario on Claude Sonnet, less with prompt caching. Behind a spend limit and off by default | Debrief panel slot; `question_responses` pattern; a `Grader` interface in `packages/grader` (to be added) |
| Trials | In-browser coding challenges (Sandpack for TS) that upgrade a card's frame | Mastery tiers on `<Card>` |
| Full matches | Turn-based play against a threat deck, Archenemy-style: draw, turns, resources | `mode` on `GameState`; XState phases |
| Questions on wrong plays | Questions after dead or misplaced cards, explaining the better card | `contributions[...].dead` |
| Level 3 scenarios | Ambiguous requirements, hidden threats, trade-offs with no clean answer | `threatVisibility: 'hidden'` |
| New sets | System Design (introduces `response` cards and stats like latency and throughput), Security (OWASP Top 10, STRIDE), Algorithms (preconditions such as *Sorted*, Big-O stats), React, Rust | Set-agnostic engine; `kindLabels`; tags |
| Deckbuilding and draft | Build decks from your collection; draft mode as system design interview practice | Card pool per scenario |
| Print-and-play | PDF export of cards for in-person study | `<Card>` component |
| Figma design tokens | Sync colors and type from Figma into Tailwind | `packages/ui` |

**Open questions for the owner**

- [x] Working title: **Arcane Architecture** (confirmed).
- [x] Styling: Tailwind + Radix, restyled to an original visual identity (Section 8.6).
- [x] Progress is private per user (ADR 017).
- [x] Next sets: System Design, then Algorithms, then React (ADR 018; Section 15).
- [ ] Is 0.35 the right default probability for a clarification question, or should it be higher while the bank is small?
- [ ] Should the repo be public on GitHub? It would show the codebase as a portfolio piece; the content is your own and the art is linked, not stored.
- [ ] Approve the visual identity spike (Section 8.6) before WP-07 starts.

## 14. Building with Claude Code

The owner does a one-time setup of about an hour: accounts, secrets, OAuth apps and branch protection. After that, each work package is one prompt. Claude Code plans, branches, builds, tests, commits, pushes and opens a PR. Vercel deploys a preview, and the owner reviews and merges. Anything involving secrets, money or production data stays manual.

### 14.1 Who does what

| Step | Who | How |
| --- | --- | --- |
| Create an empty private GitHub repo `arcane-architecture` | Owner | GitHub web UI |
| Protect `main`: require a PR, require CI to pass, block force-pushes, squash merge only | Owner | GitHub → Settings → Branches (or rulesets) |
| Add this doc as `docs/design.md` | Owner | Export this doc as Markdown, commit it as the first commit |
| Add the agent kit (`CLAUDE.md`, `.claude/`, PR template) | Owner | Copy from 14.3–14.5, or from the starter kit zip |
| Install the Supabase CLI and Docker for a local dev database | Owner | One-time install |
| Create the hosted Supabase project (production) | Owner | Supabase dashboard; save the database password in a password manager |
| Create a GitHub OAuth app and enable GitHub login in Supabase Auth | Owner | GitHub Developer settings → OAuth Apps; paste the client ID and secret into Supabase; set the callback URL Supabase shows |
| Import the repo into Vercel, Root Directory `apps/web` | Owner | Vercel dashboard. Every PR gets a preview deployment; merges to `main` deploy production |
| Production env vars in Vercel | Owner | Supabase URL, publishable (anon) key, pooled `DATABASE_URL`. Or install the Supabase integration from the Vercel Marketplace, which syncs them automatically |
| Connect Supabase and Vercel MCP servers to Claude Code | Owner, once | See 14.2 |
| Scaffolding, code, tests, migration files, Storybook | Claude Code | One work package at a time (14.6) |
| Run migrations on the **local** database | Claude Code | `pnpm db:migrate` against the local Supabase stack |
| Run migrations on **production** | Owner | `pnpm db:migrate:prod` after merging a PR that adds a migration |
| Merge PRs | Owner | Always a human |

**Two databases.** Agents only ever touch the local Supabase stack, started with `supabase start` (it runs in Docker). The hosted project holds real data and is changed only by the owner. Locally, sign in with Supabase's built-in email login, which local mail capture catches; GitHub OAuth is set up only on the hosted project.

### 14.2 MCP servers (optional, recommended)

These let Claude Code read deployment logs and inspect the production schema without your pasting them in. Run each once from the repo root, then authenticate inside Claude Code with `/mcp`.

```bash
# Supabase: scoped to one project and read-only, so agents can inspect but never change production
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<your-project-ref>&read_only=true"

# Vercel: deployments, build logs, docs
claude mcp add --scope project --transport http vercel https://mcp.vercel.com
```

`--scope project` writes these to `.mcp.json`, which is committed. Authentication stays on your machine. Never remove `read_only=true` from the Supabase entry.

### 14.3 `CLAUDE.md` (repo root)

Claude Code loads this file at the start of every session. It stays short and points to the design doc instead of importing it, because the design doc is too long to load every time.

```markdown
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
```

Path-scoped rules in `.claude/rules/` load only when Claude touches matching files:

- `engine.md` (paths `packages/engine/**`): Section 6.5 rules plus the replay-test requirement.
- `content.md` (paths `content/**`): ID rules, validation, never renaming IDs, the question checklist.
- `db.md` (paths `apps/web/src/db/**`): `requireUser()` on every query, `prepare: false`, local-only migrations.
- `ui.md` (paths `packages/ui/**`): tokens only, accessibility guardrails, a story for each component.

### 14.4 `.claude/settings.json` (committed)

The `CLAUDE.md` rules are guidance. These permissions are enforced by Claude Code itself, and GitHub branch protection enforces the rest on the server. Use all three layers.

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(pnpm *)",
      "Bash(supabase start)", "Bash(supabase stop)", "Bash(supabase status)",
      "Bash(git status)", "Bash(git diff *)", "Bash(git log *)", "Bash(git add *)",
      "Bash(git commit *)", "Bash(git switch *)", "Bash(git fetch *)",
      "Bash(git pull --rebase origin main)",
      "Bash(git push -u origin wp/*)", "Bash(git push origin wp/*)",
      "Bash(git push -u origin fix/*)", "Bash(git push -u origin content/*)",
      "Bash(git push -u origin docs/*)", "Bash(git push -u origin chore/*)",
      "Bash(gh pr create *)", "Bash(gh pr view *)", "Bash(gh pr checks *)"
    ],
    "ask": [
      "Bash(pnpm add *)",
      "Bash(gh pr merge *)"
    ],
    "deny": [
      "Bash(git push origin main*)", "Bash(git push * main*)",
      "Bash(git push --force*)", "Bash(git push -f*)",
      "Bash(git reset --hard*)", "Bash(git rebase -i*)",
      "Bash(pnpm db:migrate:prod*)", "Bash(vercel *)", "Bash(supabase db push*)",
      "Read(**/.env)", "Read(**/.env.local)", "Read(**/.env.*.local)"
    ]
  }
}
```

Deny rules win over allow rules. Pattern matching on shell commands is not airtight, which is why branch protection on GitHub is the real guarantee that `main` only changes through a reviewed PR.

### 14.5 `.github/pull_request_template.md`

```markdown
## WP-xx: <title>

### What changed
<2-5 bullets>

### Acceptance criteria (copied from docs/design.md)
- [ ] ...

### How it was tested
<commands run, new tests, screenshots or Storybook links for UI>

### Decisions
<new ADRs, new dependencies and why, or "none">

### Out of scope / follow-ups
<anything noticed but deliberately not done>
```

### 14.6 Running a work package

Use the CLI or the VS Code extension; both read the same `CLAUDE.md`, rules and settings. The VS Code extension shows diffs inline, which helps for UI work. Paste:

```text
Implement WP-08 from docs/design.md.
Start in plan mode: read Sections 2, 3, 5, 6, 14 and WP-08, then show me a plan with the files you will create
and the tests you will write. After I approve: create branch wp/08-engine-core, build it in small commits,
keep `pnpm lint typecheck test build` green, push, and open a draft PR using the template.
Stop and ask at any of the CLAUDE.md stop conditions.
```

Run independent work packages in parallel (for example WP-05 and WP-08 after WP-02) in separate git worktrees, so the sessions never share a working directory. Review each PR against its acceptance criteria and the Vercel preview, then squash-merge. If a session goes wrong, close the PR and delete the branch; `main` is never at risk.

**Keeping docs current.** Once `docs/design.md` is committed, the repo copy is the source of truth. Design changes go through a `docs/` PR, with an ADR when a decision changes. This doc on claude.ai becomes the original snapshot.

## 15. Adding a new topic set

A new topic is a new folder under `content/sets/`. The engine changes only when a topic needs a mechanic the engine doesn't have yet, and then the mechanic is added as a generic feature with an ADR, never as topic-specific code. This section is the playbook for the first build and for every future agent.

### 15.1 What a set may change

| Changes freely inside a set | Needs a generic engine feature first (RFC + ADR + work package) | Never allowed |
| --- | --- | --- |
| Kind labels, budget label, tags, keywords, stat definitions, cards, threats, scenarios, questions, art picks | New requirement kinds, new stat types or aggregation rules, new phases or player events (for example a response window), new card fields the engine reads | Code that branches on a set ID, card ID or card name; UI components built for one set; editing another set's IDs |

### 15.2 Planned sets and engine fit

| Set | Example cards (kind) | Example threats | Engine work first |
| --- | --- | --- | --- |
| **System Design** (next) | Load Balancer, Cache, Queue, Read Replica, CDN (unit); Rate Limiting, Observability (modifier); Idempotency Key, Consistent Hashing (tool); Shard, Add Replica (action); Retry with Backoff, Circuit Breaker, Failover (response); Event-Driven, Microservices (paradigm) | Traffic Spike, Node Failure, Thundering Herd, Hot Partition, Network Partition, Cascading Failure | **(1) Numeric stats with aggregation:** throughput sums, latency adds along a path, availability multiplies, cost sums; `stat` requirements check the totals. **(2) Response window:** after a threat is revealed, the player may play `response` cards from a reserve before it resolves. **(3) Optional:** threat severity that scales with a stat, e.g. a spike above capacity |
| **Algorithms** | Array, Hash Map, Heap, Graph (unit); Sort (action, provides `sorted`); Binary Search (tool, requires `sorted`); Two Pointers, Sliding Window, BFS, Dynamic Programming (tool) | Input of 10⁶ items, "must be O(n log n)", unsorted input, negative edge weights | **Ordinal stats:** Big-O classes ordered O(1) < O(log n) < O(n) < O(n log n) < O(n²), aggregated by `max`. Preconditions already work through tags. Trials (stretch) fit best here |
| **React** | Component, Custom Hook, Context Provider (unit); Memoization, Suspense Boundary, Error Boundary (modifier); Composition, Lift State Up, Colocate State (tool/action) | Prop Drilling, Stale Closure, Excess Re-renders, Effect Loop, Fetch Waterfall, Hydration Mismatch | None expected. The Rules of Hooks become `forbid` requirements |

After v1, Phase 5 is System Design: WP-15 (stat aggregation), WP-16 (response window), WP-17 (System Design content). Each is specified using this playbook before it starts.

### 15.3 Playbook

1. **Write the Set Brief** (`docs/sets/<set-id>.md`, template in 15.4). Claude drafts it in plan mode and the owner approves it. No content files yet.
2. **Check engine fit.** List every mechanic the brief needs and map each one to an existing primitive: kind, tag, `TagExpr`, requirement, stat, threat severity or partial mitigation. For each gap, write `docs/rfcs/<nnn>-<feature>.md` and an ADR, then build it as its own work package. It MUST be tested with neutral fixtures, not the new set's content, and merged before any content.
3. **Scaffold** with `pnpm content:new-set <set-id> --prefix <p>` (a WP-03 follow-up). It creates the folder and a `set.json` skeleton.
4. **Author, in this order, validating after each step:** tags and `set.json` → keywords → cards → threats → scenarios with reference solutions → questions (Section 12) → art picks (the owner approves a table of picks before they are committed).
5. **Pass the quality gates.** `pnpm content:report --set <id>` MUST show:
   - every tag is provided by at least 1 card and used by at least 1 requirement or threat;
   - every threat can be mitigated by at least 1 card in the set;
   - every scenario has a passing reference solution and at least 3 decoys;
   - every card appears in at least 1 scenario pool;
   - every card has at least 2 reviewed questions;
   - at least 1 scenario exists for each level the set claims.
6. **Release.** Set `version` to 1.0.0, add `CHANGELOG.md` in the set folder, and open PR `content/<set-id>-v1`. The codex and scenario list pick the set up automatically, with no UI change.

Sets are self-contained in v1: a scenario's pool uses only its own set's cards. Cross-set scenarios (for example System Design using Foundations' Interface) are a later feature that needs shared tags.

### 15.4 Set Brief template

```markdown
# Set Brief: <Set Name> (`<set-id>`, prefix `<p>`)

## Goal
What a player can do after mastering this set (2-3 sentences).

## Levels covered
L1 / L2 / L3, and what each level means for this topic.

## Kind labels
unit -> ..., modifier -> ..., tool -> ..., action -> ..., response -> ..., paradigm -> ..., resource -> ...
Budget label: ...

## Stats (if any)
| id | label | type (number / ordinal) | aggregation | higher is better? |

## Tags (15-30)
| tag | meaning |

## Cards (20-40)
| id | name | kind | level | cost | responsibility (1 sentence) | provides | requires |

## Threats (10-20)
| id | name | level | severity | what goes wrong | mitigated by | partial |

## Scenarios (3-6)
| id | level | brief | budget | requirements | threats | reference solution |

## Engine fit
Every mechanic -> the primitive it uses. Gaps -> proposed RFC titles.

## Out of scope
Topics deliberately left for a later set or version.
```

### 15.5 Prompts and skills

Start a new set with this prompt in Claude Code:

```text
We're adding the <topic> set. Read docs/design.md Sections 5, 6 and 15, and use content/sets/foundations as
the reference. Draft docs/sets/<set-id>.md from the Set Brief template. Flag every mechanic that does not map
to an existing engine primitive. Do not create content files. Open a docs/ PR when the brief is ready for review.
```

WP-01 also adds two Claude Code skills, so these workflows can be started by name in any future session:

- `.claude/skills/new-set/SKILL.md` covers Section 15: brief → fit check → scaffold → author → gates → release.
- `.claude/skills/generate-questions/SKILL.md` covers Section 12: report → prompt → review checklist → validate → commit.

Each skill is a short procedure that points to the doc sections rather than copying them, so the doc stays the single source of truth.
