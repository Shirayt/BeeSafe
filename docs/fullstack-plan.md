# Plan: frontend, backend and data layer

Status: phases 1 to 8 done (2026-12-16). The site is the React app and its API, and `legacy/` is gone; the last commit that has it is the tag `old-site`. This file is kept as a record of the plan and its decisions, so it still speaks of `legacy/`, `client/` and `server/`. How the code works now is in the [README](../README.md). Supabase, login, hosting and AI each get a plan of their own.

## Goal

Move BeeSafe from a static site that saves to the browser to a standard full-stack app: a React frontend and a layered backend. In this plan the server saves its data in a file, behind repository interfaces; the Supabase (Postgres) database is plugged in later without changing the rest. Users see the same site, in the same language and with the same behaviour. Login comes after this plan, as its own plan; this plan prepares for it but does not add it. Supabase and the AI features (Claude) are also left for later; see "Not in this plan".

## Decisions

| Question            | Decision                                                                                                                          | Why                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language            | TypeScript everywhere, `strict: true`                                                                                             | The industry default for this stack; types are shared between frontend and backend                                                                                                 |
| Repository          | One repository, npm workspaces: `client`, `server`, `shared`                                                                      | One pull request can change the API and the page that uses it; no extra tools                                                                                                      |
| Frontend            | React + Vite + React Router                                                                                                       | The most used React setup                                                                                                                                                          |
| Data in the browser | TanStack Query for everything read from the backend                                                                               | The standard for loading, caching and refreshing server data in React                                                                                                              |
| Backend             | Node + Express, in layers: routes → controllers → services → repositories                                                         | The layered architecture we chose; each layer only calls the one below it                                                                                                          |
| Data storage        | In this plan: a JSON file on the server (`backend/data/dev-data.json`, git-ignored), behind repository interfaces. Supabase later | The repository pattern: services depend on interfaces, so the storage is swapped later without touching services, controllers or the frontend. No account and no Docker needed now |
| Validation          | The unit schema stays JSON Schema and the server checks units with it (Ajv). zod checks the small request bodies                  | The unit schema already exists, has tests and generates `docs/unit-template.md`                                                                                                    |
| AI (Claude)         | Not in this plan. The three AI features use their sample texts, and the code that calls Claude is removed                         | `window.claude` exists only inside Claude artifacts; calling Claude from our own server needs a paid API key. Added later as its own plan                                          |
| Styles              | The current CSS files, each page with its own, in `<head>` only while it is shown (phase 6). No Tailwind, no CSS Modules for now  | The look must not change; restyling is a separate decision                                                                                                                         |
| Tests               | Vitest (both sides), Supertest (API), React Testing Library, Playwright (whole pages)                                             | The standard tools for this stack; Playwright replaces the screenshot scripts outside the project                                                                                  |
| The current site    | Moves to `legacy/` and keeps working until the last page is ported                                                                | Every phase can be compared with the old site                                                                                                                                      |

## What moves where

Since phase 1 the current site is in `legacy/`, so every path on the "today" side below is inside it (`js/shared/units.js` is `legacy/js/shared/units.js`).

### Saved data → server

| Saved in the browser today   | Key                               | Collection (later: Supabase table)     |
| ---------------------------- | --------------------------------- | -------------------------------------- |
| Ready-made units             | `js/content/he/units.js`          | `units` (seeded, `created_by` empty)   |
| Units a teacher created      | `sqUnits`                         | `units`                                |
| Best XP per unit and stage   | `sq.prog`                         | `stage_scores`                         |
| The chosen unit              | `sq.cur`                          | `players.current_unit_id`              |
| Day streak                   | `sq.streak`, `sq.last`            | `players.streak`, `players.last_visit` |
| What a stage saves beyond XP | `sqWorlds`, `sqCase`              | `stage_state`                          |
| The bee's look               | `sqBee`, `sqBeeAll`               | `players.bee`, `players.bee_all`       |
| The educator feed's posts    | `educator-feed.js`, `sqFeed.mine` | `feed_posts` (the sample posts seeded) |
| Thanks and saves on posts    | `sqFeed.thx`, `sqFeed.save`       | `feed_reactions`                       |

Stays in the browser: the language choice (`sqLang`). It is a setting of this device, not data. The buddy chat of the current visit is not kept at all, only in memory (step 11).

Progress saved in a browser today is not moved to the server; it is demo data.

### Texts and content

- Interface texts: `locales/he.js` → `frontend/src/i18n/locales/he.json`, read with react-i18next. The keys stay the same.
- Stage content (`js/content/he/stage-*.js`, `queenb-lines.js`, `dashboard.js`) → `frontend/src/content/he/*.ts`, typed. It moves to the database in a later plan, with an editor for it.
- The prompts sent to Claude (`buddy.prompt.*` and the unit and lesson prompts) are not ported. They stay in git history for the AI plan.

### Code

| Today                                               | After                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `pages/**/*.html` + `js/pages/*.js`                 | `frontend/src/pages/*Page.tsx`                                                                                     |
| `<stage-header>` (`js/shared/stage-header.js`)      | `<StageHeader>` component, same markup                                                                             |
| `page-text.js` (`data-i18n` hooks)                  | `t()` in JSX                                                                                                       |
| `Utils` (`$`, `esc`, toast, confetti, shuffle)      | React renders, and escapes on its own; `<Toast>`, `useConfetti`, `shuffle()` in `frontend/src/lib`                 |
| `Sound`                                             | `useSound()` and a `SoundProvider` (the mute state)                                                                |
| `StageProgress`                                     | `useStageProgress()` (saves through the API)                                                                       |
| `QB` (QueenB), `Buddy`                              | `QueenBProvider`, `<QueenB>`, `<Buddy>`                                                                            |
| `SQU` (units): list, choose, save, feed             | `backend/src/services/units.service.ts` + `frontend/src/api/units.ts`                                              |
| `unit-template.js`, `json-schema.js`                | `shared/src/unit/` (schema, types, `upgrade`, `problems`)                                                          |
| `stage-route.js`, `SQU.stagePage`                   | React Router routes (`/units/:unitId/stages/:n`)                                                                   |
| `connectClaude('sample')`                           | removed: create-unit, the dashboard and the buddy use their sample texts, as they do today without `window.claude` |
| `connectClaude('downloads')` (stage 5)              | a normal browser download (`<a download>`)                                                                         |
| `three.min.js`, `i18next.min.js` in `assets/vendor` | npm packages `three` and `i18next`                                                                                 |

## Layout

```
BeeSafe/
  package.json              workspaces + scripts that run both sides
  frontend/
    index.html
    vite.config.ts          the build, the dev server's /api proxy, the test projects
    public/                 favicon
    src/
      main.tsx              makes the QueryClient, i18n and the router, and renders <App>
      app/                  App.tsx (providers), routes.tsx (every route, lazy), RootLayout.tsx
      pages/                one component per screen; stage/ picks the page of each stage
      components/           shared UI: StageHeader, ProgressDots, Toast, QueenB, Buddy…
      hooks/                usePageStyles, useStageProgress…
      sound/                the sounds and the mute switch (SoundProvider, useSound)
      api/                  http.ts (fetch + player ID + errors), one file per resource, query keys
      i18n/                 setup, choose-lang, the test language, locales/he.json
      content/he/           stage content
      styles/               today's shared CSS files, and sheets.ts
      assets/               fonts and images
      test/                 the tests' setup, fake API and render helpers
    test/                   the tests that read files (parity with legacy/)
  e2e/                      Playwright: the client and the server together
  eslint-rules/             the project's own ESLint rules
  backend/
    src/
      index.ts              starts the server
      app.ts                builds the Express app (used by the tests too)
      config/env.ts         reads .env and checks it with zod; stops if something is missing
      routes/               *.routes.ts: URL + middleware → controller
      controllers/          *.controller.ts: read and check the request, call a service, send the result
      services/             *.service.ts: the rules. No Express, no SQL
      repositories/         *.repository.ts: the interfaces. local/ implements them on a memory store (tests) or a file store (development); supabase/ comes later
      schemas/              zod schemas of the records, for data read from outside
      content/              reads the ready-made content
      middleware/           errorHandler, notFound, playerId, validate
      errors/               AppError, NotFoundError, ValidationError
      container.ts          builds repositories → services → controllers once (the composition root)
    content/he/             the ready-made units and the sample feed posts (JSON)
    data/                   dev-data.json (git-ignored)
  shared/
    src/
      unit/                 the unit schema, its types, upgrade(), problems(), parseUnit()
      model/                the records the repositories store: Player, UnitRecord, StageScore…
      api/                  request and response types of every endpoint
  legacy/                   today's site, until phase 8
```

### The rules of the layers

- **Routes** only connect a URL and its middleware to a controller.
- **Controllers** know HTTP and nothing else: they read `req`, check it (zod), call one service, and send JSON with the right status. They don't use the database.
- **Services** hold the rules: checking a unit, best XP wins, the streak, what publishing does. They get repositories passed in (a parameter, not an import), so tests give them fake repositories. They don't know HTTP.
- **Repositories** turn rows into the shared types and back. They don't hold rules.
- Errors are thrown as `AppError` subclasses and turned into a response in one place (`errorHandler`), always in the same shape: `{ "error": { "code": "unit_not_found", "message": "…" } }`.

## API

All under `/api`, JSON. Each request carries `X-Player-Id`: a random ID the browser creates once (until login, it tells players apart; it is not security).

| Method       | Path                           | Does                                                                         |
| ------------ | ------------------------------ | ---------------------------------------------------------------------------- |
| GET          | `/health`                      | the server is up                                                             |
| GET          | `/units?lang=he`               | the units the map shows: the ready-made ones and the player's own            |
| GET          | `/units/:unitId`               | one unit                                                                     |
| POST         | `/units`                       | save a unit a teacher created (checked with the template) → 201 + `Location` |
| GET          | `/me`                          | the player: current unit, streak, bee look (created on first request)        |
| PATCH        | `/me`                          | change the player: current unit, bee look, what is open (merge patch)        |
| POST         | `/me/visits`                   | count today's visit for the streak                                           |
| GET          | `/me/scores`                   | best XP of every unit and stage                                              |
| PUT          | `/me/scores/:unitId/:stage`    | save XP (the server keeps the best)                                          |
| DELETE       | `/me/units/:unitId/progress`   | reset a unit: its scores and stage state → 204                               |
| GET          | `/me/units/:unitId/state/:key` | what a stage saved (`null` before it saves)                                  |
| PUT          | `/me/units/:unitId/state/:key` | save it                                                                      |
| GET          | `/feed`                        | posts, with the player's thanks and saves                                    |
| POST         | `/feed/posts`                  | publish one of the player's own units → 201                                  |
| PUT / DELETE | `/feed/posts/:postId/thanks`   | thank / take back → 204                                                      |
| PUT / DELETE | `/feed/posts/:postId/save`     | save / take back → 204                                                       |

The request and response types are in `shared/src/api/`. Errors: 400 for a request in the wrong shape (`invalid_request`, with every problem) or without a player ID, 403 for publishing a unit that is not yours, 404 for a unit or post that does not exist, 422 for a unit outside the template (`invalid_unit`, with its problems) or a visit date that is not today (`invalid_date`).

## Data model

The collections the repositories store, with their fields. The file store keeps them in this shape, and the same shape becomes the Supabase tables later, so nothing above the repositories notices the switch.

```
players        id (uuid), currentUnitId → units, streak, lastVisit (date), beeLook, beeChosen,
               allBeeItemsOpen, allStagesOpen, closetSeen, createdAt
units          id, lang, title, templateVersion, rich, content, createdBy → players (empty = ready-made), createdAt
stageScores    playerId, unitId, stage (1–5), bestXp, updatedAt          one per (playerId, unitId, stage)
stageState     playerId, unitId, key, value, updatedAt                  one per (playerId, unitId, key)
feedPosts      id (uuid), kind ('unit' | 'lesson'), unitId → units, title, summary, authorName,
               authorRole, color, grade, tags, classes, demoThanks, say, peek, gain, parts,
               createdBy → players, createdAt
feedReactions  playerId, postId → feedPosts, kind ('thanks' | 'save'), createdAt
```

- The types of these records live in `shared/`, so the client, the services and every repository use the same ones.
- Every repository method is `async` (returns a `Promise`), even in the file store, so the Supabase version fits the same interface.
- The ready-made units and the sample feed posts are not copied into the file. The repositories read them from the content files and add what was saved, so a change in the content shows without resetting anything.

## Security from the start

- There are no secrets in this plan. `backend/.env` (git-ignored) holds only settings; `backend/.env.example` lists them. When Supabase comes, its keys go there and only there.
- `helmet` (security headers, CSP), CORS only for the client's address, a body size limit.
- Until login, anyone who knows the address can call the teacher endpoints. **The app is not put on the internet until login is done**; phases 1–8 run on the computer only.
- Before it is on the internet, with login: a rate limit (per player and per IP, stricter on the endpoints that write), and pages in `GET /feed` (a limit and a cursor) once it can grow without end.

## Steps

Every step ends the same way: `npm run check` passes (format, lint, types, tests), and the step is one commit. Every phase ends with the pages it touched compared with `legacy/` (Playwright screenshots + clicking through), and a pull request.

### Phase 0: before starting (you)

- [x] Merge the `stage-header` pull request into `main`.
- [ ] Nothing else: no database account and no Docker.

### Phase 1: workspaces and tools (branch `fullstack-setup`) ✓

1. [x] Move the current site to `legacy/` with `git mv`, so its history stays, with its tests, scripts and README. Fix the paths in the ESLint config, `.editorconfig`, `.prettierignore`, `.gitattributes` and the docs script; `docs/` stays at the root.
2. [x] npm workspaces: `shared`, `server`, `client` and `legacy` (`@beesafe/*`), each with its own `package.json`. Node 24 in `.nvmrc`.
3. [x] TypeScript 6.0: `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and more), and one `tsconfig.json` per package that extends it. `shared` has neither DOM nor Node types.
4. [x] ESLint: typescript-eslint's `strictTypeChecked` and `stylisticTypeChecked` for TypeScript, with type information (`projectService`). Prettier stays with today's settings.
5. [x] Vitest in `shared`, `server` and `client`. `legacy` keeps Node's test runner.
6. [x] Root scripts: `typecheck` and `test` run every package's own script; `check` = format + lint + types + tests.
7. [x] GitHub Actions (`.github/workflows/check.yml`): `npm ci` and `npm run check` on every pull request and push to `main`, read-only, a new push cancels the older run.
8. [x] A new root README for the repository; the site's README moves to `legacy/README.md`.

Decided along the way:

- **TypeScript 6.0, not 7.0.** 7.0 is the new native compiler, and typescript-eslint supports TypeScript up to 6.0. Move when it supports 7.
- **No project references.** `shared` is an internal package with no build step: it exports its `.ts` source and the client and server compile it. Simpler, and standard for packages that are not published.
- **`legacy` is a workspace** with its own tests and `docs` script, so removing it in phase 8 is one folder and one line.
- **The React lint plugins and `npm run dev` wait for phases 4 and 6**, when there is a server and a client to use them.
- **`--passWithNoTests`** is on in `shared`, `server` and `client` until each has its first test; remove it then, so a test file that is not found is an error.
- **Node 20 is no longer supported**: Vitest 5 needs Node 22.12 or later. `.npmrc` has `engine-strict=true`, so `npm install` stops on a Node version that `engines` does not allow.
- **The workflow's actions are pinned to a commit**, with the version in a comment, and the checkout leaves no token behind (`persist-credentials: false`), as GitHub's security hardening guide recommends. Dependabot (`.github/dependabot.yml`) proposes updates to them and to the npm packages once a week; it skips TypeScript 7.
- **Shared editor settings** in `.vscode/`: the recommended extensions (ESLint, Prettier, EditorConfig, Vitest), format on save, and the project's TypeScript instead of the one built into VS Code.

### Phase 2: the shared package (branch `fullstack-shared`) ✓

1. [x] Move the unit schema from `unit-template.js` to `shared/src/unit/schema.ts`, unchanged, with the stages in `shared/src/stages.ts`.
2. [x] The `Unit` type generated from the schema (`npm run generate`), so the schema and the type can't drift.
3. [x] `upgrade`, `withoutUnknownFields` and `problems` in TypeScript, using Ajv. The problem codes, paths and order stay the same.
4. [x] Vitest tests for the new code, with the cases of `legacy/tests/unit-template.test.mjs`, `units.test.mjs` and `json-schema.test.mjs`.
5. [x] Generate `docs/unit-template.md` from the new schema; the table is identical, only the header changed.

Decided along the way:

- **Ajv instead of a port of `json-schema.js`.** Ajv is the standard JSON Schema validator; `strict` mode also checks the schema itself. Two of its strict checks are off, with the reason in `validator.ts`: `strictTypes` and `strictRequired`, which do not allow `if`/`then` to rely on the types and fields of the schema around them.
- **A problem has a code, a path and params, and no message.** Each side writes the message in its own language. The group a rule counts (red flags, safe messages) is a key in `MATCHING_GROUPS`, not Hebrew text.
- **The `Unit` type is generated into a file (json-schema-to-typescript), not inferred (json-schema-to-ts).** Inferring from a schema this size is slow for the editor and gives unreadable errors; a generated interface is plain to read. A test fails when the file is out of date.
- **The old site keeps its own template, its code and its tests** until phase 8. `shared/test/legacy-parity.test.ts` checks that both give the same schema, problems (in the same order), upgrades, `LIMITS` and `SCREENS`, so a change made in only one place fails the check.
- **The API types moved to phase 5**, where the endpoints are written. Types without the code that uses them would only be guessed.
- **`shared/test/` and `shared/scripts/` have their own `tsconfig.json`** with Node's types; `shared/src/` still has neither DOM nor Node.
- **`.ts` in imports** (`allowImportingTsExtensions`), so the same import works in tsc, Vitest and tsx without a build; `erasableSyntaxOnly` forbids the TypeScript syntax that would need one (enums, namespaces).
- **The schema, the games and `LIMITS` are frozen** (`deepFreeze`). Ajv compiles each schema once, so a change made to the schema later would be ignored without a word; frozen, it is an error.
- **New code is commented in English**; the Hebrew descriptions in the schema stay, since they are the template's docs for the teachers and for Claude.

### Phase 3: the data layer (branch `fullstack-data`) ✓

1. [x] The record types in `shared/src/model/` (`Player`, `UnitRecord`, `StageScore`, `StageState`, `FeedPost`, `FeedReaction`), and one interface per resource in `backend/src/repositories/` (`*.repository.ts`). Every method returns a `Promise`.
2. [x] Contract tests (`backend/test/repositories/contracts/`): one suite per interface that every implementation must pass: what is saved can be read back, deleting removes only what it should, a missing record gives null, what comes back is a copy. Rules such as "best XP wins" are not tested here; they belong to the services. Later the Supabase repositories must pass the same suites.
3. [x] The local repositories (`repositories/local/`), on two stores: `MemoryStore` (tests) and `FileStore` (development). Both pass every contract test.
4. [x] `FileStore`: reads `backend/data/dev-data.json` once and checks it with zod, writes after each change (to a temporary file, then renamed, so a crash never leaves half a file), one write at a time. A change that fails changes nothing.
5. [x] The ready-made units and the sample feed posts in `backend/content/he/` (JSON), read and checked when the server starts (`src/content/ready-content.ts`), and merged with what was saved. Every ready-made unit passes the template.
6. [x] `npm run data:reset` deletes `dev-data.json`, leaving only the ready-made content.

Decided along the way:

- **One set of local repositories on two stores, not a memory copy and a file copy of each.** Two copies of every repository would drift. Only the store differs: `Store` has `read` and `write`, and a write is all or nothing in both. Supabase gets its own repositories, which pass the same contracts.
- **The content is JSON in `backend/content/`, not the old site's script files.** Those are browser scripts; the server should not run them. `backend/test/legacy-content.test.ts` checks that both copies are the same until phase 8.
- **A sample post has `daysAgo` in place of the old site's "two days ago" text**, turned into `createdAt` when the content is read, so the samples keep their age and the client can write the time in any language.
- **Three player fields the old site saves were missing from the data model**: `allStagesOpen` (`sq.all`), `closetSeen` (`sqSeen`) and `beeChosen` (`sqBee.done`).
- **A rich unit has its own type, `RichUnit`.** Its stage content is in the client's stage files, so it does not fit the template; the old site never checked it either. `parseRichUnit` checks everything else, and `UnitRecord.unit` is `Unit | RichUnit`, so code must check `rich` before it reads a stage part.
- **`parseUnit` in `shared/`** (upgrade, then check) is the one way to read a unit from outside the code: the content files, the data file, and in phase 5 a request.
- **A saved unit that no longer fits the template is left out and reported once**, as the old site did, so one broken unit does not break the list. A broken content file or data file stops the server instead: those are mistakes to fix, not data to skip.
- **The zod schemas of the records are in `backend/src/schemas/records.ts`**, for every place the server reads records from outside: the data file and the content now, the database rows later.
- **Both stores check the data before every save**, with the same zod schema that checks the file when it opens. A bug in a repository then fails its request, and never writes a file the server can no longer open. The file store also flushes the temporary file to the disk before the rename, as npm's `write-file-atomic` does, so a power cut cannot leave an empty file.
- **Resetting a unit is two deletes (scores, then stage state), not one transaction.** The local store and Supabase's API have no transaction across tables; when it matters, it becomes one database function.

### Phase 4: the backend skeleton (branch `fullstack-server`) ✓

1. [x] `config/env.ts`: reads and checks `NODE_ENV`, `HOST`, `PORT`, `CLIENT_ORIGIN`, `DATA_STORE` (`file` or `memory`), `DATA_FILE` and `LOG_LEVEL`; stops with every wrong one listed. Plus `backend/.env.example`.
2. [x] `app.ts` / `index.ts`: Express 5, `helmet`, CORS for the client only, a 100 kB JSON body limit, request logs (`pino-http`, with a request ID sent back in `X-Request-Id`), `/api/health`, and a clean stop on Ctrl+C or SIGTERM.
3. [x] The errors: `AppError`, `NotFoundError` and `ValidationError`, `notFound` and `errorHandler`, in one response shape. Bad JSON is a 400, a body over the limit a 413, and anything else a 500 that is logged and hides its message. Tests for each.
4. [x] `parseRequest(req, schemas)` (zod) for the controllers, and the `playerId` middleware (checks that `X-Player-Id` is a UUID).
5. [x] `container.ts`: loads the content and builds the repositories that `DATA_STORE` names, once. The tests build their own with a memory store.

Decided along the way:

- **Node runs the TypeScript itself, with no build and no runner** (`npm run dev` = `node --watch`). Node 22.18 and 24 strip the types; the code uses only TypeScript that can be stripped (`erasableSyntaxOnly`). So the minimum Node was 22.18 (22.22 since phase 6, for React Router).
- **No `dotenv`**: Node reads `backend/.env` itself (`--env-file-if-exists`). `loadConfig(env)` only checks the values, so the tests give their own.
- **`parseRequest` instead of a `validate()` middleware.** Express 5 does not let a middleware replace `req.query`, and a middleware cannot give the controller the types of what it checked. The controller calls `parseRequest` and gets typed values, or a 400 with every problem, each at its place (`body.title`).
- **The `playerId` middleware does not create the player.** That would be data access below the controllers, and a write on every request. The services create the player when they first need it (phase 5: `GET /me` and every save).
- **The server listens on `127.0.0.1` by default** (`HOST`): until there is login, it is not reachable from other computers on the network either.
- **Request logs are one line per request** (ID, method, URL, status, time), without headers: shorter, and nothing login will put in them is ever written. pino's redaction is kept as a second guard.
- **`CLIENT_ORIGIN` is kept as an origin** (`http://localhost:5173`, never with a slash or a path), since that is how a browser sends it and CORS compares it exactly; only http and https are allowed.
- **Every 4xx from reading the body is the client's error**, answered with its status (`bad_request` when it has no code of its own), not a 500 logged as a bug.
- **A crash is logged before the process ends**: an uncaught exception or rejection is written as `fatal` with its stack, then the process exits, since it can no longer be trusted. An error the server has after it started is logged, and it goes on.
- **The default paths are in `config/paths.ts`**, so the settings do not depend on the repositories, and `npm run data:reset` deletes the file `DATA_FILE` names.
- **The clean stop is in `server.ts` (`startServer` → `stop()`), so it is tested**: a request still open when the server stops ends first. `index.ts` only connects Ctrl+C and SIGTERM to `stop()`; that part cannot be tested on Windows, which has no signals to send a process.

### Phase 5: the backend features (branch `fullstack-api`) ✓

For each resource, in this order: request and response types → repository → service → controller → routes → tests. Units first, because everything uses them. The request and response types go in `shared/src/api/`, one file per resource, so the client uses the same ones.

1. [x] Units: `GET /units`, `GET /units/:unitId`, `POST /units`. The service checks a new unit with the template (upgraded first, unknown fields and the fields the site fills dropped), and lists the units in the language asked for, or in Hebrew when there are none in it, as the map does.
2. [x] The player: `GET /me`, `PATCH /me` (current unit, bee look, what is open), `POST /me/visits` (the streak rule moves from `map.js` to the service).
3. [x] Scores: `GET /me/scores`, `PUT /me/scores/:unitId/:stage` (best XP wins), `DELETE /me/units/:unitId/progress`.
4. [x] Stage state: `GET` / `PUT /me/units/:unitId/state/:key`. Only the known keys are allowed.
5. [x] The feed: `GET /feed`, `POST /feed/posts`, thanks and saves.
6. [x] Tests at two levels: services with in-memory repositories (the rules, fast), in `test/services/`; and routes with Supertest on a container with in-memory repositories (the HTTP side), in `test/routes/`: status codes, shapes, `Location`, every error case and the player ID. None of them needs a file or a database.

Decided along the way:

- **One `PATCH /me` instead of `PUT /me/current-unit` and `PUT /me/bee`.** It is a merge patch (RFC 7396): only the fields sent change, and a bee slot sent as `null` goes back to the default. Unknown fields are a 400, and so are the ones only the server sets (the streak).
- **Resetting a unit is `DELETE /me/units/:unitId/progress`**: it deletes the progress, not the unit, so the path says so.
- **No player IDs in responses.** A unit and a post say `mine: true/false` instead; whoever made them stays on the server. A player sees the ready-made units and their own; a unit made by another player can still be opened by its ID (that is how a post links to one).
- **The visit date comes from the client** (`{ today: "2026-12-14" }`), since the streak follows the player's own day, not the server's time zone. It may be at most a day away from the server's UTC day; further is a 422. A date on or before the last visit changes nothing. That is a deliberate difference from the old site, where a clock moved back started the streak again.
- **A player publishes only their own units** (403 `not_your_unit` otherwise). The post takes its title and summary from the unit; the author's name, role and grade come from the client until there is login.
- **422 for a request in the right shape whose content is wrong** (a unit outside the template, a date too far away); 400 stays for the wrong shape. Thanks and saves answer 204 and can be repeated.
- **The error codes are one type, `ErrorCode`, in `shared`**, so the client can handle each by name and the server cannot answer one the client does not know.
- **`findOrCreate` reads first and writes only when it creates the player**, so a request does not write the data file just because it named a player.
- **The request schemas (zod) `satisfies` the request types in `shared`**, so they cannot drift apart. `Location` is in the CORS exposed headers, so the client can read it.
- **A change that depends on what is saved happens in one repository step**, so two requests at the same time cannot lose one: `scores.saveBest` keeps the higher XP (in SQL, an upsert with a condition), and `players.update` changes the bee's look by slot (in SQL, jsonb `||`). A service reads first only to skip a write it does not need.
- **The repository filters, not the service**: `units.listForPlayer(playerId)` gives the ready-made units and the player's own, so a database never sends every player's units to be filtered.
- **Every API answer is `Cache-Control: no-store`**, errors included: each is about the player asking (by a header a cache does not see) or about now.
- **`PATCH /me` takes `application/merge-patch+json`** (its media type in RFC 7396) as well as `application/json`. IDs in paths are taken as they are, not trimmed.

### Phase 6: the frontend shell (branch `fullstack-client`) ✓

The app around the pages: build, styles, languages, the API client, the router and the shared parts every stage uses. No page is ported yet (phase 7); each route shows a placeholder until its page comes.

1. [x] **Vite + React + TypeScript in `frontend/`.** React 19, Vite 8 (`@vitejs/plugin-react`), `strictPort` 5173. The dev server sends `/api` to the server (`API_PROXY_TARGET`, default `http://127.0.0.1:3000`), so the browser calls its own origin and needs no CORS. Two TypeScript projects, as Vite's own template: `tsconfig.app.json` (the browser code: DOM, `vite/client`, JSX) and `tsconfig.node.json` (`vite.config.ts`: Node), under a `tsconfig.json` that only references them. `npm run dev` at the root starts both sides (`concurrently`).
2. [x] **Assets and styles.** Fonts and images go to `frontend/src/assets/` and are imported, so Vite gives them hashed names that can be cached forever; only the favicon is in `frontend/public/`. The shared CSS (`base`, `theme`, `effects`, `student`, `teacher`, `stage-header`) goes to `frontend/src/styles/`. The old site keeps its copies until phase 8; a test checks that the copies are the same (the font paths aside).
3. [x] **A page's CSS is on the page only while the page is shown**, as with today's separate HTML pages: each route names its stylesheets, imported with `?inline`, and `<PageStyles>` puts them in `<style>` elements that go when the route does. Today's CSS is written per page and clashes between pages (eleven pages each style `.toast` their own way; stages 1 and 3 do not load `base.css` at all), so loading it all at once, as a bundle does, would change the look. Making it safe to load together (CSS Modules or `@scope`) is a restyle, a decision after this plan.
4. [x] **Languages.** i18next + react-i18next, choosing as today (`?lang=` → the saved choice in `sqLang` → the browser → Hebrew). `locales/he.json` is today's `he.js` as JSON, with typed keys (a `t('no.such.key')` is a type error). `<html lang dir>` follows the language. The pseudo-language `en-XA` is ported, with its tests. The texts only the new app has (the not-found page, errors, loading) are under `app.*`; a test checks that every other text equals the old site's. The stage content (names, goals, which page each unit plays) moves to `frontend/src/content/he/stages.ts`, typed, with the same fallback to Hebrew.
5. [x] **The `no-hardcoded-text` rule** moves to `eslint-rules/` at the root, gets JSX (text and attributes), and runs on `frontend/src` except the content and the locales. The React rules: `@eslint-react`, `react-hooks` (with the React Compiler's checks), `react-refresh`, `jsx-a11y` (the `-x` fork, which supports ESLint 10) and TanStack Query's.
6. [x] **The API client.** `api/http.ts`: one `fetch` wrapper that adds `X-Player-Id` and JSON, reads the error shape into a typed `ApiError` (status, `code` from `ErrorCode`, details), handles 204 and a network failure, and passes the abort signal on. `api/player-id.ts`: a UUID made once with `crypto.randomUUID()` and kept in `localStorage` (until login). One file per resource with typed functions for every endpoint, the query keys in one place, and TanStack Query hooks (`useUnits`, `useUnit`, `useMe`, `useScores`, `useSaveScore`…). The `QueryClient` does not retry a 4xx.
7. [x] **The router** (React Router, data mode): `/`, `/closet`, `/units/:unitId/stages/:n`, `/teacher/create-unit`, `/teacher/dashboard`, `/teacher/feed`, and a not-found page. Each page is loaded when it is first opened (a lazy route), so each is its own bundle. The stage route reads the unit and picks its page as `SQU.stagePage` does, the stage 1 variants included; an `n` that is not 1–5 is the not-found page. An error page for anything a page throws. Each page sets its `<title>` (React 19).
8. [x] **Shared parts.** `<StageHeader>` (the same markup as `<stage-header>`, so its CSS works as it is), `<ProgressDots>`, `<Toast>` + `useToast`, `SoundProvider` + `useSound` (the sounds and the mute button), `useStageProgress` (saves the best XP through the API). What needs QueenB (her words at the start and end, the unlocked items) comes with her in phase 7.
9. [x] **Tests.** Vitest with jsdom and Testing Library for the components and hooks, and MSW for the API in them (the requests the app really sends, answered at the network). Playwright in its own workspace, `e2e/`: it starts the server on a memory store and the client on their own ports, and checks that the app opens in Hebrew, right to left, talks to the API, and shows the not-found page. `npm run test:e2e`; not in `npm run check`, since it needs a browser installed (`npx playwright install chromium`).

Decided along the way:

- **The language is chosen by the app's own `choose-lang.ts`, not `i18next-browser-languagedetector`.** i18next matches a language to any supported one that starts with it, so an English browser (`en-US`) or `?lang=en` got the test language `en-XA`. The old site's rule is kept: a tag matches exactly, or by its language part (`he-IL` → `he`), and the test language only by its full name.
- **The stage pages' choice (`page`, `templatePages`) is code, in `pages/stage/stage-pages.ts`**, not content: it does not change with the language. The stage texts (name, game, goal) are content.
- **The stage route's loader loads the unit through the `QueryClient`** (`queryClient.query`, the replacement of the deprecated `ensureQueryData`), and the page reads it with `useSuspenseQuery`: the data starts loading with the page's code, not after it, and is in the cache when the page renders. A unit that does not exist is the API's 404, shown as the not-found page.
- **Muting lasts while the app is open**, also from stage to stage (the old site forgot it on every page). The `AudioContext` is made once, at the first sound.
- **The client has two Vitest projects**: the app's tests in jsdom with MSW, and the tests that read files (the parity with the old site) in Node. MSW answers at the network, so the tests go through `http.ts` as the app does; a request with no answer fails the test.
- **The end-to-end tests are their own workspace (`e2e/`)** with their own ports (server 3100 on a memory store, client 5174), so they never use a dev server or its data. GitHub runs them in their own job, with the report kept when they fail.
- **The `no-hardcoded-text` rule moved to `eslint-rules/`** at the root, with its own tests (`RuleTester`), since both the old site and the client use it.
- **React Router 8 needs Node 22.22**, so that is the minimum now.
- **The language is fixed for the life of the page**, as on the old site (another language is another visit, with `?lang=`), so the test language's texts are made only when it is shown.
- **For the hosting plan:** the page styles are `<style>` elements the app adds, so a Content Security Policy needs `style-src 'self' 'unsafe-inline'` (or a nonce); the build writes source maps next to the code (`build.sourcemap`), to keep or to upload to an error tracker and hide; and the errors the error page catches are only in the browser's console until there is an error tracker.
- **All the interface texts are in the first bundle** (about 150 kB gzipped with React and the libraries). If they grow in phase 7, each page's texts can become its own i18next namespace, loaded with the page.
- **The texts the new app has and the old site does not are under `app.*`** (loading, not found, error, "not ported yet"). They are new Hebrew texts, to be reviewed.

### Phase 7: the pages, one at a time

Each page of `legacy/` becomes a React page with the same look and behaviour, reading and saving through the API. This is the biggest phase: the old pages are about 27,000 lines, about half of them in stages 2 and 3. So it goes in steps. Each step is one page, or one part every page needs, and ends with `npm run check` and `npm run test:e2e` passing.

**Steps 0 to 2: the base, the map and the closet**

0. [x] **What every student page needs.**
   - `DEFAULT_UNIT_ID` (`stranger`) moves to `@beesafe/shared`. The server and the client both mean it when `currentUnitId` is null.
   - `frontend/src/queenb/` holds QueenB: the closet items (`items.ts`, with today's ids, colours and unlock rules), the default look and the unlock rules (`unlock.ts`), and `<QueenB>`, her drawing as a React SVG component. The drawing is the same SVG as `QB.svg()`, written in JSX. A test draws every item with both versions and compares the two SVG trees, so the drawing is checked item by item, not by eye. Her animations (`.qb-live`, `.pop`) are a CSS file of their own. Every class in it starts with `.qb`, so it can be loaded with the app and not only with one page.
   - The player's numbers come from the API, not from `localStorage`:
     - XP is the sum of the best scores;
     - a certificate is a unit whose last stage has a score;
     - the streak is `player.streak` (at least 1, as today).
   - There is no `QueenBProvider`. The look and the numbers are server data, already in TanStack Query's cache (`useMe`, `useScores`). A context would only be a second copy of them.
   - Dressing her changes the look at once: `useUpdateMe` writes the change into the cache before the request (an optimistic update) and puts the old player back if the request fails.
   - Her lines (`legacy/js/content/he/queenb-lines.js`) go to `frontend/src/content/he/queenb.ts`, with a parity test.
   - `<StudentHeader>`: the logo, the streak, the XP, the certificates and the bee that opens the closet, shared by the map and the closet.
   - Dates and numbers use `useFormat()`. It uses the page's language for `Intl`, and English in the test language, as `I18n.formatDate` does today.
1. [x] **Map** (`/`).
   - The unit card, the stage path with its road, the closet card, the other units, the tools and the first-visit onboarding.
   - The first visit to the map each day is counted with `POST /me/visits`, using the player's own date.
   - "Open all", "reset", "meet again" and the onboarding choices go through `PATCH /me` and `DELETE /me/units/:id/progress`.
   - The road is measured after layout (`useLayoutEffect` and a `ResizeObserver`), as today.
   - While the onboarding dialog is open, the rest of the page is `inert`, so focus cannot leave it. Today `aria-modal` only says so.
2. [x] **Closet** (`/closet`): the tabs (an ARIA tab list with arrow keys), the items, "surprise", the "open all" demo switch, and `closetSeen`.

**Steps 3 to 11: the other pages, in this order**

3. Stage 1, all three variants (the investigation board's state through `/me/units/:id/state/case`). In three parts:
   - [x] **3a. What every stage needs, and `stage-1-generic`** (the units in the template, `bully` and `share` today).
     - `frontend/src/pages/stage/kit/` is the part of `legacy/js/shared/stage-progress.js` every stage uses:
       - `<QueenBOpening>`: her line at the top of the brief (`stageOpenings[n]`, or `otherUnits.stageOpenings[n]` for a unit in the template).
       - `<QueenBEnding>`: her line at the top of the end, by the stars (3 and more: `threeStars` and joy; 1: `oneStar` and happy; else `twoStars` and wink). The line is chosen once, when the end appears, and she appears 350 ms after it, as today.
       - `<StageEndLinks>`: the link to the next stage (`progress.toNextStage`) and back to the map.
       - `useStageEnd(unit, stage)`: called once when the stage ends. It saves the XP (`PUT /me/scores/…`) and compares the player's numbers before and after, with the score the server kept. Items that this score opened show in `<UnlockDialog>` 1.6 s later, with the old melody.
       - `<UnlockDialog>`: a native `<dialog>` opened with `showModal()`. The browser then makes the page behind it inert (focus can only leave it for the browser's own bar), and closes it with Escape. A click outside the card closes it too. "Wear now" dresses QueenB through `PATCH /me` (optimistic, as in the closet), and focus goes back to where it was when the dialog closes.
       - Her styles (`qbCss`, a string in `stage-progress.js`) become `kit/stage-queenb.css`, with a parity test against the string.
     - `<StageHeader>` bumps the XP when it changes (`.xp.bump`, as `Utils.showXp`).
     - `throwConfetti()` moves to `frontend/src/effects/confetti.ts`, as it was: pieces added to `<body>` and taken out after 4.5 s, none with reduced motion.
     - `useArrows()` gives the arrows in the direction of the text (`I18n.arrows`).
     - The page: the brief with the level buttons, the phone (home screen, chat, class group, alerts), the evidence board, the hint, and the end with the pattern chain. The clues come from the unit's `s1`, the ordinary messages between them from its `s2`, as `gapp()` builds them. A found clue flies to its slot (`.fly`), as today.
     - Its texts (`brief.tag` and `otherUnits`) go to `frontend/src/content/he/stage-1-generic.ts`, with a parity test.
     - Tests: the page from the API (the clues of the unit, the count, wrong and right taps in both levels, the hint, the end, the XP saved, the unlock dialog), a Playwright path (find all 6 clues, the score saved, the map shows the stage done), and comparisons with the old page: the brief and the phone's home screen, in Hebrew and in the test language.
   - [x] **3b. `stage-1-feed`** (the `feed` unit). Noa's phone and her feed. Unlike the generic page, its story is fixed content (`stage1Feed`), not the unit's `s1`; the unit gives only the header.
     - **The flow:** the brief (with Noa's file) → the phone (the basic level starts on the home screen, the challenging one on the lock screen, whose code is her birthday from the file, +30 XP) → "to fixing the feed" once enough clues are found (6, or 8 in the challenging level) → fixing the feed (actions that move a meter; three of them make it worse) → the end, with 1 to 3 stars by the clues found.
     - **The phone:** eight apps. Pixo (the feed with "behind the scenes" and "why am I seeing this?", her profile and her activity), messages, gallery, notes, browser, screen time, notifications and settings, and a dock.
     - **One `<Tap>` component for everything that can be tapped.** Today every item gets `data-clue` or `data-dec` in an HTML string, and one click listener on `#view` sorts them out. `<Tap>` takes the item (`clue`, or `ordinary`, or the general explanation of its kind), renders it as a button-like element with the stamp once found, and calls the page through a context. The same `data-clue` attribute stays on it, for the hint and for the comparisons.
     - **The rules as pure functions** (`feed-case.ts`, tested): how many clues are needed, the stars, the meter's label and colour, the posts of the preview, the XP at the end (30 and 5 for each helpful action), and where a clue is (which app, tab, thread or note), which the hint needs. Today the hint names the thread, the note and the burst by id (`adi`, `diary`, `burst`); found from the content instead, it still points to the same places, and still works when the content changes.
     - **The drawings** (`art()` and `pic()`: the posts' images and the gallery) become `<FeedArt>` and `<GalleryPicture>`. Their gradient ids come from `useId()`; today two drawings of the same kind on one screen share an id.
     - **The evidence board** is a drawer. It closes with ×, the backdrop and Escape, as today. Focus moves to × when it opens and back to "evidence board" when it closes; today it stays behind it.
     - The found clue flies to the counter, as today. `<Flight>` moves to the kit, with its end size and length as options, as both pages use it.
     - Fixed inline styles (the home screen's gradient, the profile's header, the burst's badge, the night mode banner…) become classes in `stage-1-feed-extra.css`. Colours that come from the content (an app's icon, an account's picture) and computed sizes (the hours of screen time, the meter) stay styles.
     - The content (`legacy/js/content/he/stage-1-feed.js`) goes whole to `frontend/src/content/he/stage-1-feed.ts`, typed, with a parity test.
     - **Tests:**
       - `feed-case` unit tests.
       - Component tests: the lock screen, the feed's two buttons, a clue and an ordinary item in both levels, the hint, the drawer, the step to fixing the feed, the meter, and the end with its stars and the XP saved.
       - A Playwright path in the challenging level: unlock the phone, find 8 clues, open and close the board from the keyboard, fix the feed, and see the score saved (240 XP) and shown on the map.
       - Comparisons with the old page, in Hebrew and in the test language: the brief, the home screen, the lock screen, the feed, and the fixing screen.
   - [x] **3c. `stage-1`** (the rich `stranger` unit), with the board's state through `/me/units/:id/state/case`. Noa's phone and the investigation board. Like the feed, its story is fixed content (`stage1`), and the unit gives only the header.
     - **The flow:**
       - The brief: Talia's message, Noa's file and the four steps.
       - The phone and the board side by side. The basic level starts on the home screen; the challenging one starts on the lock screen, whose code is Noa's birthday from the file (+30 XP).
       - Items are collected to the board with ＋ or by dragging. Two cards are picked, and the right explanation of their link chosen (+30 XP a link).
       - Three links solve the case. The end shows under the game (+50 XP, saved), and the investigation goes on: each later link adds its XP and saves it again, as today.
       - "Play again" empties the board and goes back to the brief.
     - **The phone:** 14 apps and a dock. Messages (5 threads), a game, Pixo (Noa's profile, Talia's and Dani's), Instagram and its story archive, the calendar, mail and calls, the gallery (12 photos and each one's details), the image search, notes, the browser, screen time, notifications and settings. Beside it: the witnesses (3 people, their questions and answers), in place of the screen.
     - **One list of what can be collected.** Today each card copies the item's text from the screen (`innerText`), and the board saves that copy. Here `case-items.ts` builds every item that can be collected from the content:
       - a stable ID from its place (`msgs/dani/3/0`: the thread, the day, the message), its text, date, source and picture, and its key in the pairs;
       - the screens show an item by its ID, through `<Collectible>` (＋, dragging, `data-item` for the CSS);
       - the board saves only the IDs, so a saved board shows in the page's language, and a change in the content cannot leave a card with text that no longer exists.
     - **The saved board** is `{ version: 1, cards: [ids], links: [{ a, b }] }` under `/state/case`:
       - It is read with TanStack Query and checked on read, as `loadCase()` did: unknown IDs, links without a pair, and repeated cards or pairs are dropped. The server keeps any JSON there, so the client checks it.
       - It is saved after each change, the whole board.
       - Saves go one at a time, in order (a TanStack Query mutation `scope`), so an older board cannot arrive last.
       - The cache gets the new board before the request (an optimistic update), so leaving and coming back shows it. A failed save shows the app's toast and loads the saved board again.
       - "Play again" saves an empty board, so no new endpoint is needed.
     - **The rules as pure functions** (`case-board.ts`, tested): the pair of two cards, adding and removing cards and links, the XP, and which question QueenB asks.
     - **The drawings** (`ART`, Dani's photo, the apps' icons) become components, with gradient ids from `useId()`, and a test against the old page's, as for the feed. The images (`noa-profile.svg`…) are imported through Vite.
     - **The link's explanations** are a form with radio buttons, as today, shuffled once for each pair tried. `shuffle()` moves to `frontend/src/lib/shuffle.ts`.
     - **Focus:** a screen that changes takes focus when the old one had it, as today, since the button pressed is gone with it. The witnesses close with their button, Escape, or the home bar.
     - QueenB's guiding question shows in the board's QueenB panel, and `<Buddy>` says it too (step 11).
     - The content (`legacy/js/content/he/stage-1.js`) goes whole to `frontend/src/content/he/stage-1.ts`, typed, with a parity test. The page's CSS is a copy of the old one.
     - **Tests:**
       - `case-items` and `case-board` unit tests.
       - Component tests:
         - the brief and the lock screen;
         - collecting from a screen and from a witness;
         - the board saved after each change;
         - a link, right and wrong, and a pair already found;
         - QueenB's question, and the image search;
         - a saved board restored, with broken entries dropped;
         - the end with the XP saved, and play again.
       - A Playwright path in the challenging level: unlock the phone, collect six items (one by dragging), make three links, see the end and the score saved, then reload and see the board restored.
       - Comparisons with the old page, in Hebrew and in the test language: the brief, the home screen, the lock screen, and the board with collected cards.
       - Every item of every screen and witness collected on both pages, and the two boards' cards compared, text by text.
4. [x] **Stage 5** (`stage-5`, every unit): a memory game of situations and responses, then the certificate.
   - **The flow:**
     - The brief: QueenB, the two kinds of card, and the levels. The basic level has 6 pairs, 90 seconds and a peek at all the cards at the start; the challenging one has 8 pairs, 75 seconds and no peek.
     - The board and "what we learned" side by side. Two cards are turned at a time. A pair stays open, gives 15 XP (30 when it follows another pair: the streak) and adds its lesson to the list; two cards that don't match turn back.
     - When the time is up, a dialog offers to go on without the clock. The game is not lost.
     - The last pair opens the certificate: the seconds left are added as XP, the score is saved, QueenB speaks, and the stage's dot in the header becomes "done". The player writes her name, the certificate is drawn, and it can be downloaded.
   - **Where the pairs come from:** a rich unit (`stranger`) plays the pairs and skills of the content (`stage5`). A unit in the template plays its own `s5.pairs` (up to the most `LIMITS` allows, the 7th and 8th in the challenging level only, and "situation: response" when a pair has no lesson) and its `s5.skills`, or the general skills of the content.
   - **The rules as pure functions** (`memory-game.ts`, tested): the levels, the deck for a unit, the deal, a reducer for the board (turn a card, a match, a miss, turn back, the peek), the XP of a match and the bonus for the time left. The page keeps the board in a ref too, as the XP is kept (`useStageXp`), because the second card's outcome is decided in the same click.
   - **The clock** (`useCountdown`): `requestAnimationFrame` started in an effect, and cancelled when the game ends or the page closes. It gives the seconds left and the share of the time left, for the bar.
   - **The time-up dialog** keeps the old markup (`.timeup.on`). While it is open, the page behind it is `inert`, as on the map; focus goes to "continue" and comes back where it was; Escape also continues.
   - **The certificate** (`certificate.ts`): the old `drawCert()` as a function that draws on a canvas context with the texts already translated, the direction and the numbers it is given. The page loads the fonts first, as today.
   - **The download** (`lib/download.ts`): a real download, without `window.claude`. The canvas becomes a PNG blob, an `<a download>` with an object URL is clicked, and the URL is revoked. Only if the browser cannot make the blob is the image shown with the "save the image" help (`#saved`), as the old page did without Claude.
   - **The name form** is a real form: the error is tied to the field (`aria-invalid`, `aria-describedby`), and after the first certificate the button says "update the name".
   - **Screen readers:** each card is named by its place ("card 3"), with its text while it is open and "pair found" once it is matched, and a live region says what each turn showed, as today.
   - `StageHeader` gets a `done` option for the current dot, which only this stage changes.
   - The content (`legacy/js/content/he/stage-5.js`) goes to `frontend/src/content/he/stage-5.ts`, typed, with a parity test; the CSS is copied whole.
   - **Tests:**
     - `memory-game` unit tests.
     - The certificate drawn with both versions on a recording context, and the calls compared (`frontend/test/certificate-parity.test.ts`), as the drawings are compared.
     - Component tests: the brief and the levels, the deal, the peek, a match and a miss, the streak, the time-up dialog, the end with the XP saved, the name needed, the certificate and its download, and a unit in the template with its own pairs.
     - A Playwright path in the challenging level: every pair found, the certificate drawn and downloaded, the score saved, and the certificate counted on the map.
     - Comparisons with the old page, in Hebrew and in the test language: the brief, the board, and the certificate (with Playwright's clock, so the time runs out the same way on both pages and the XP is the same).
5. [x] **Stage 4** (`stage-4`, every unit): "Bee Squad", a canvas game. QueenB flies, collects the bubbles that help a friend, marks the ones that don't with honey, then flies her swarm to the friend.
   - **The flow:**
     - The brief: QueenB, the scenario, the two parts of the game, the keys, the levels and "fly". The basic level has 80 seconds and slow bubbles, fewer of them harmful. The challenging one has 60 seconds, faster bubbles, more harmful ones, and bubbles that vanish sooner.
     - The game: the arena (a canvas in the garden), the time and the swarm in the HUD, a pause button and a honey button. Before the flight, a "ready?" card. Touching a helpful bubble adds two bees and XP. Touching a harmful one sends two bees away. Honey shot at a harmful bubble marks it (right), and at a helpful one says it actually helps. Each touch shows a line and why.
     - When the time is up, or every helpful bubble is collected, the friend appears. QueenB flies to her, the swarm circles her, and her face turns happy.
     - The end: a small scene of the friend and her bees, the title, 1–3 jars of honey, the numbers, what helped, more ways to help, what to avoid, the lesson, the XP saved, "play again", the next stage and the map. QueenB speaks by the jars, and new items open the unlock dialog.
     - Pause: the button, P or Escape, and on its own when the tab is hidden or the window loses focus.
   - **Where the actions come from** (`squad.ts`, tested): the unit's `s4` (friend, scenario, helpful, harmful), cleaned as the old page cleaned it: trimmed, cut at the longest text a bubble holds, a general "why" for an action without one, the general set of the content when there are fewer than 4 helpful or 3 harmful, at most 10 and 8. What the old page wrote to the console for a unit's author is returned as a list, and the page logs it in development only. A unit in the template gets the texts written for any friend (`otherUnits`), and its own lesson.
   - **The game as a class without React or the DOM** (`swarm-game.ts`, tested): the levels, the state, one step per frame with the frame's time, the touches, the honey, the friend, and the XP and jars at the end. Chance and the measuring of text come in as arguments, so tests (and the comparisons) decide them. A game loop changes its state in place 60 times a second, so it is a class with methods, not a reducer. It tells the page what happened through events (a helpful bubble collected, a harmful one touched, honey landed, no bubble near, the friend appears, arrived, finished), and the page turns them into text, sound and XP.
   - **The drawing** (`swarm-draw.ts`): the old drawing functions, reading the game's state and the theme's colours, unchanged in what they draw.
   - **The arena** (`SwarmArena.tsx`): the canvas, its size (`ResizeObserver` and the device's pixel ratio), the pointer and the keys, the `requestAnimationFrame` loop, and the pauses, all started in effects and stopped when the game ends or the page closes. The HUD changes four times a second, as before, not on every frame.
   - **QueenB and the friend as pictures** (`sprites.ts`, drawn by `SpriteSheet.tsx`): the canvas draws pictures, not React. Each one is `<QueenB>` drawn in a hidden element, read as SVG, its floor shadow taken out, and drawn into a small canvas, two wing positions each, again when her look or the size changes. QueenB wears the player's look; the friend wears the default look in another colour, with worried brows, as on the old page.
   - **The ready and pause cards** keep the old markup (`.over .card`). Each is a non-modal dialog: focus goes to its button, and P or Escape still work.
   - **The theme button** in the header (its slot is ready in `StageHeader`) sets `data-theme` on `<html>` while the page is open and takes it away when it closes. It is not saved, as before. The canvas reads the colours again when the theme changes.
   - **Done in step 11:** the chat bee is hidden while flying on a narrow screen (`body.playing`), and pausing when it is pressed. **Not ported:** the `?tune` helper (`window.__squad`) is not ported: tests fix chance and time instead.
   - The content (`legacy/js/content/he/stage-4.js`) goes to `frontend/src/content/he/stage-4.ts`, typed, with a parity test; the CSS is copied whole.
   - **Tests:**
     - `squad` and `swarm-game` unit tests: the cleaning and its fallbacks, the levels, a bubble that appears and fades, the touches, the honey, the deck, the friend, the circle, the end, the XP and the jars.
     - Component tests: the brief and the levels, the ready card, pause and resume (button, P, Escape, a hidden tab), honey with no bubble near, the friend and the end with the XP saved, play again, and a unit in the template with its own friend and lesson.
     - A Playwright path: the time runs out, QueenB flies to the friend, the end shows, the XP is saved, and the next stage opens. And pause with P and Escape in a real browser.
     - Comparisons with the old page, in Hebrew and in the test language, with chance fixed and Playwright's clock paused, so both pages draw the same frames: the brief, the ready card, the flight after a few seconds, and the end. And the brief in the dark theme.
6. [x] **Stage 2** (`stage-2`, every unit): "The Bee Kingdom", a 3D platform game in three.js. QueenB flies through four worlds; on the way, creatures bring messages. Landing on one from above blocks it (a red flag), touching it from the side accepts it (a safe message).
   - **The flow:**
     - The brief: QueenB, the two ways to decide, the keys, the levels and "to the world map". The basic level has 3 hearts, creatures that stop to talk, and a long glide. The challenging one has 2 hearts, creatures that keep moving, a short glide, and the grey cases (`hardOnly`).
     - The world map, in 3D: four islands, the open ones yellow, the others locked. "Previous", "next", the arrow keys, Enter and "play". A world opens when the one before it is done, or when the player has every stage open.
     - A world: the garden, the city (a cable car and a lift), the night (mushrooms that bounce, and the lens lights the dark), and the cloud boss. Nectar drops, honey jars (a heart), a checkpoint flower, and the hive at the end, closed until seven decisions are made. The HUD: hearts, nectar, decisions, and the way to the hive.
     - The truth lens follows the pointer: inside it the world is a hologram, and a message under it shows its warning signs and, for an account that pretends, who is really behind it. L or its button turns it off.
     - The boss: a cloud that rains messages from every world. Each right decision weakens it, each wrong one strengthens it; it throws lightning from its second phase.
     - Each decision shows a line and why. Running out of hearts shows "try again"; finishing a world shows its numbers, the next world and "to the summary".
     - The end: the numbers, the mistakes to remember, the lesson, the XP saved, "play again", the next stage and the map. QueenB speaks, and new items open the unlock dialog.
   - **What is saved:** how many worlds are done, under the unit's `worlds` (`useSaveStageState`), a number as on the old site; the stage route loads it with the unit. The XP at the end, as every stage.
   - **Where the messages come from** (`kingdom-messages.ts`, tested): a rich unit plays each world's messages from the content; a unit in the template plays its own `s2` messages in every world, its city has another opening when no message pretends (`realFrom`), and its own lesson. Each world takes up to 5 safe messages and 6 red flags, shuffled; the basic level leaves out `hardOnly`.
   - **What the lens finds** (`lens-scan.ts`, tested): the warning signs' patterns (the content's) in a rich unit, the message's own `sign` and `words` in a unit in the template, and "pretends" for an account that pretends. It returns the text in parts, marked or not, and the signs, so React renders them; the old page built HTML.
   - **The game as classes without three.js, React or the DOM** (`kingdom-game.ts`, `cloud-boss.ts`, tested): the worlds' layouts (`worlds.ts`), the grid, QueenB's moves and collisions, the creatures, the drops, the jars, the platforms that move, the checkpoint, the hive, the hearts, the decisions and the boss, one step each 1/60 s as on the old page (`fixed-step.ts`). Chance comes in as an argument. It tells the page what happened through events, and the page turns them into lines, sounds and XP.
   - **The drawing in three.js** (`three-kit.ts`, `world-models.ts`, `world-scene.ts`, `map-scene.ts`, `bee-model.ts`, `kingdom-view.ts`): the old models, lights, camera and lens, unchanged in what they draw. What the old page kept in one closure is split by what it draws, and everything three.js makes (geometries, materials, textures, the renderer) is disposed of when a world is left or the page closes. The old page never did.
   - **three.js 0.128.0, the version the old page ships**, from npm, so the port draws the same pixels and the comparisons can check it. Moving to the current version changes colours and light (its colour management and light units changed since), so it is a change to look at on its own, after the port.
   - **QueenB in 3D** is a picture on a plane that faces the camera, as on the old page: `<QueenB>` drawn hidden, made into pictures (happy and sad, two wings each) and given to three.js as textures. The pictures from the drawing are shared with stage 4 (`queenb/pictures.ts`, `QueenBPictures.tsx`).
   - **The arena** (`KingdomArena.tsx`): the canvas and its size, the loop, the keys, the pointer for the lens, and the touch pad, all started in effects and stopped when the page closes. Without WebGL it says so, as the old page did.
   - **On top of the arena, in React:** the message bubble, the lens ring, the HUD, the boss's bar, the world map's bar, the lines, and the cards. The bubble and the ring move on every frame, so the loop places them through refs; what they show changes only when the creature or the lens changes, and that goes through state. The HUD changes only when its numbers do.
   - **The cards** ("try again", a world finished) keep the old markup (`.over .card`), each a non-modal dialog with focus on its first button. Stage 4's card moves to the kit for this (`kit/GameCard.tsx`).
   - **Done in step 11:** the chat bee (`<Buddy>`) and its hints (`s2.hints`). **Not ported:** the `?tune` helper (`window.__bee`) is not ported.
   - The content (`legacy/js/content/he/stage-2.js`) goes to `frontend/src/content/he/stage-2.ts`, typed, with a parity test; the CSS is copied whole.
   - **Tests:**
     - Unit tests: the messages, the lens, the fixed step, and the game (moving, jumping, gliding, falling, the four decisions, the hive, the checkpoint, jars, platforms, mushrooms, the boss's phases, lightning and end).
     - Component tests, with the three.js view replaced by a fake (jsdom has no WebGL): the brief and the levels, the world map (locked, open, the keys), a world's opening line, a decision with its line and XP, falling and "try again", a world finished with the worlds saved, the end with the XP saved, play again, and a unit in the template with its own messages and lesson.
     - A Playwright path in a real browser: the world map with saved worlds, a world started, QueenB moved with the keys and the touch pad, a creature's message read with the lens, and a fall.
     - Comparisons with the old page, in Hebrew and in the test language, with chance fixed and the clock paused: the brief, the world map, and each world after a few seconds of flying (with the bubble and the lens).
7. [x] Stage 3: **the new time machine from PR #5** (branch `react/stage-3-pixi`, PixiJS), brought into this structure, instead of a port of the old page. PR #5 itself is not merged: its `frontend/`, `backend/` and `shared/` would be a second app beside this one. What is taken from it, and where it goes:
   - **The game's rules** (`games/time-machine/engine.ts`: a stop, the late stop, stars, XP, the summary by day) go to `pages/stage/time-machine/time-machine.ts` with Shira's tests, as they are. The result is saved as every stage saves it: the best XP through `useStageProgress`, not her `/api/progress`.
   - **The screen** (`scene/`: the room, the phone, the notifications, the day card, the stamp, drawn in PixiJS with `HTMLText` for Hebrew) goes to `time-machine/scene/`. New dependencies: `pixi.js` 8 and `@pixi/react` 8. The stage route already loads each page on its own, so only stage 3 brings Pixi. Its fonts are our Fredoka files in `frontend/src/assets/fonts`.
   - **The game's run** (her `TimeMachine.tsx`: the brief, QueenB's plea, the tour, three screens of messages, why send them back, the replay, thanks, the summary) becomes `TimeMachinePage.tsx` with the stage kit (`StageHeader`, `UnlockDialog`, the XP), its async loop in a hook (`use-time-machine.ts`) and the side panel in small components. Her dev-only `?level=` and `window.__stage3` are not taken.
   - **Stopping with the voice** (`useStopWords.ts`, the browser's speech recognition) comes as it is: off unless the player turns it on, with the note that the browser may send the voice out.
   - **What the canvas shows is also in the page's text:** the message on the screen now, in a hidden live region. A screen reader can follow the game, and Playwright knows when to stop.
   - **The content** (her `content/he/units/stranger.json`) is the same as `legacy/js/content/he/stage-3.js`. It goes to `frontend/src/content/he/time-machine.ts`, typed with her types (`Level`, `Message`, `WarningSign`), with a test that it equals the old file. Not taken: the photos from the future and their captions, which her game does not show.
   - **A unit in the template** (`s3`: its warning signs, the tricky messages, the chat and group names, QueenB's words) plays its own messages among the ordinary ones (`otherUnits`), as on the old page (`legacy/js/pages/stage-3.js`). Her branch has no such units, so this part is new: a pure function from the unit to the game's levels, with tests.
   - **The texts:** the interface texts she uses are in our `he.json` already, except two that she added (`stage3.guide.missed` and `stage3.end.wrongStops`, with plurals); they are taken from her branch.
   - **The look:** her `styles.css` becomes `time-machine.css`, with the colors and fonts of `theme.css` instead of copies.
   - **Not taken:** her backend (units from JSON, progress in memory, a demo user), her `shared/game.ts` and `shared/unit.ts` (a second unit format), and her app frame. The four-games registry can come back when the unit has 4 games.
   - **Done, and how it differs from the plan above** (`pages/stage/time-machine/`):
     - `time-machine.ts` (the rules), `levels.ts` (the content's screens, or a template unit's own signs among the ordinary messages), `use-time-machine.ts` (the run, as a hook), `use-stop-words.ts` (the voice), `scene/` (Pixi: `draw.ts`, `Screen.tsx`, `fonts.ts`, `view.ts`), `TimeMachinePage.tsx`, `TimeMachineEnd.tsx`, `time-machine.css`, `day-name.ts`.
     - XP is live: 15 for each sign in the header as it is caught, and the stars' 10 each at the end; the total is saved once, as every stage does.
     - The content is the whole of `legacy/js/content/he/stage-3.js` (with the photos' captions, `images` and `otherUnits`, which the Pixi screen does not show), typed in `content/he/time-machine.ts` with a parity test. A unit's own story, lesson and sign alerts come as the old page chose them.
     - No new Hebrew text: every text the game needs was already in `he.json` (the plural forms of "missed" and "wrong stops" too).
     - The text is drawn with `padding: 4`: without it PixiJS cut the first letter of a right-to-left line (seen in the screenshot).
     - `StagePlaceholder` is gone: every stage has its page.
     - `pixi.js` 8 and `@pixi/react` 8 are in the stage 3 bundle only (the main bundle did not grow).
     - **Tests:** the rules, the levels, the voice (a fake recognition) and the page with a list standing in for the canvas (the whole game, with 13 signs and with none, a template unit, the voice, leaving the page) in Vitest; in Playwright, the first signs and a phone width (`time-machine.spec.ts`, `@webgl`). The whole game is not played in Playwright: the real canvas under the paused clock takes too long.
   - **Tests:** the rules and the template unit (Vitest); the page with the Pixi screen replaced by a fake (jsdom has no canvas): the brief, the plea and the tour, a sign caught, a stop on an ordinary message, a missed sign shown again, the end with the XP saved, play again, and a unit in the template; the voice with a fake speech recognition. Playwright, at 1280 and at 390, with the clock paused: a whole game from the brief to the summary, stopping on every sign. No comparison with the old page: this is a new game, with a new look.
8. [x] **Create unit** (the draft comes from the sample, as without `window.claude` today). `pages/teacher/CreateUnitPage.tsx` and `pages/teacher/create-unit/`.
   - **The flow is the old page's four screens**, all kept in the page and shown one at a time (so going back keeps what the teacher edited): details, review, assign, done. A new unit (`onNew`) starts again with a new `key`.
   - **Without AI, the draft is a copy of a ready-made unit.** A topic is matched to a unit by its words (`content/he/create-unit.ts`, from `Content.unitTopics`); a topic with no ready unit says which topics have one. The five templates still fill in for about four seconds, as they did without AI. The grade and the "what to stress" fields are kept as they were; they matter once AI comes back (the plan's AI section) and do nothing until then.
   - **The copy is made from `GET /units/:id`** and loses the fields the site fills (`id`, `n`, `demo`, `rich`, `mine`). In the test language it is pseudo, as the old page made it (`unitInLanguage`, now also behind `useUnitContent`).
   - **Editing:** every text students will see is editable in place (`<Editable>`, plain text only). The review's state (the unit, the marked fields, the approved stages) is one reducer (`review-state.ts`), and the path-based changes are pure functions (`create-unit.ts`). Before assigning, `problems()` from `@beesafe/shared` checks the unit; the problem codes become texts in `problem-message.ts` (the `unitProblems.*` texts that were waiting for it), the first field to fix is opened and focused, and every wrong field is marked until it is fixed.
   - **Saving:** `useCreateUnit`, then `usePublishPost` when the teacher shares it. When saving worked and sharing did not, trying again does not save a second copy. The demo author of a shared unit is in the content (`demoTeacher`), until there is login. "Play it as a student" sets `currentUnitId` and opens the map.
   - **Shared for the next teacher pages:** `<TeacherHeader>` (the nav marks the page shown with `aria-current`) and `DEMO_CLASSES`. `useFormat()` got `list()`.
   - **Differences from the old page:** headings and paragraphs stay headings and paragraphs for a screen reader (only inline texts are text fields); each new screen is scrolled to and focused; no text was added (the save error is `app.saveFailed`).
   - **Tests:** the rules, the reducer and the problem texts (Vitest); the page with MSW, with the real `bully` unit of `backend/content` as the sample (a whole flow, a topic with no unit, a class is needed, a unit that does not fit, a red flag that needs its sign, saving that fails halfway); Playwright against the real server (a unit made, assigned and played from the map, and a phone width); and the comparison with the old page in Hebrew and the test language for the details, the filled form and the review.
9. [x] **Educator feed.** `pages/teacher/EducatorFeedPage.tsx` and `pages/teacher/educator-feed/`.
   - **Done, and how it differs from the old page:**
     - **The parts:** `posts.ts` (the rules: the filters, which posts suit the class, the most thanked, how long ago), `FitPanel`, `FeedBars`, `PostCard`, `SideCards`, `Gain` (the before and after bar), `AssignDialog`, `ShareDialog` and `Modal`. `educator-feed.css` is a copy of the old file (checked by the parity test), and `educator-feed-extra.css` has the three inline `style`s of the old page as classes.
     - **The posts, thanks and saves are the server's** (`feedQuery`, `useReaction`, `usePublishPost`), not `localStorage`. The route's loader fetches the feed with the page's code. A thanks or a save shows when the feed comes back from the server (the hooks invalidate it), which is a moment, not at once. The class's sign and its share (`myClass`) are in `content/he/educator-feed.ts` (parity test); its name and size are the first demo class's.
     - **"Ago" is computed, not written.** The server sends the date, so the page says "2 days ago" with `Intl.RelativeTimeFormat` (whole days up to a week, then weeks, and "now" under a day), which gives the same words as the old posts' text. In the test language it is the Hebrew made pseudo, as the old content was. The old page showed "now" on a shared post for ever; this one shows it for a day.
     - **A shared post is the player's own** (`mine`): it gets the "mine" tag and "(את)" after the name, as before, and is left out of "most useful" and of what suits the class. Posts other teachers published are in the feed like the sample ones, since the server has no way to tell them apart (until there is login).
     - **The header** is `<TeacherHeader school>`: the old feed and dashboard headers show the school under the teacher's name and do not style the student link as a tab, unlike the create-unit page's.
     - **Dialogs:** the focus goes into the dialog, Tab stays inside it, Escape or a click on the backdrop closes it, and the focus goes back to the button that opened it. The old page had only the first, and the date field starts two weeks from today instead of a fixed date. Sharing waits for the server before it closes. Assigning saves nothing, as before: there is no assignment on the server yet.
     - **Sharing:** the dialog offers the player's own units from `GET /units`, and the post it makes carries the demo teacher's name, as the create-unit page's does.
     - **A save error** is the global `app.saveFailed` toast; no text was added.
   - **Tests:** the rules (Vitest); the page with MSW (the header, what suits the class, the posts, every filter, thanks and saves, a lesson and a unit assigned, "try as a student", "details", both dialogs and the focus, a unit shared, the test language); Playwright against the real server (`educator-feed.spec.ts`: filters, the dialog, trying a unit, a phone width, thanks and saves kept after a reload, a unit shared); and the comparison with the old page, in Hebrew and the test language, for the feed, filtered, empty, with the assign and share dialogs open, and with a thanks and a save.
   - **The feed is shared by every player, so the tests that change it run after the rest** (`playwright.config.ts`): the ones tagged `@feed-reacts` (thanks and saves change the counts everyone sees; they take theirs back) run one at a time after the other tests, and the ones tagged `@feed-publishes` (a post stays) after those. Without this, a post published or thanked in one test would show in the comparison of another.
10. [x] **Dashboard** (`/teacher/dashboard`): the sample class and the sample lesson. `pages/teacher/DashboardPage.tsx` and `pages/teacher/dashboard/`.
    - **Plan:**
      - **The data is a sample, as today.** A fixed class of 29 students made by a seeded function (`demo-class.ts`: the same numbers as the old page, with the same "today", assigned and due dates), the unit `stranger` and the class `c2`. Nothing comes from the server until there is login. The class picker is ported as it is: the second class stays disabled ("soon"), and `DEMO_CLASSES` does not switch the data.
      - **Cheers are page state**, lost on reload, as on the old page. There is no endpoint; that belongs to the login plan.
      - **The lesson** is `SAMPLE_LESSON` filled in (`lesson.ts`, pure, tested), after the same short wait. The AI call and its prompt are not ported (the plan's AI section). "Print" stays `window.print()`, "copy" is the clipboard with the same two toasts.
      - **The rules as pure functions** (tested): the status of a student, the funnel and its weakest step, the 14 activity bars, the summary strip and the "today" cards, filtering and sorting (`I18n.matches` and `I18n.compare` as the feed uses them), the cheer's default template and the `{name}`/`{stage}` fill. The page's state (filter, search, sort, selection, the cheers sent) is one reducer.
      - **The parts:** `TodayCards`, `SignsMap` (5 students at least for a number, as today), `StudentTable`, `Funnel`, `ActivityChart`, `PrivacyCard`, `StudentDrawer`, `CheerDialog`, `LessonDialog`, `Plane`. The feed's `Modal` is reused for the dialogs (moved to `components/` as the second page that needs it).
      - **The content** (`legacy/js/content/he/dashboard.js`) goes to `frontend/src/content/he/dashboard.ts`, typed, with a parity test. `dashboard.css` is a copy of the old file (byte for byte, checked by the parity test); the page's few inline `style`s go to `dashboard-extra.css`. The ids and classes the CSS and the comparison select stay.
      - **Accessibility on top of the port:** the drawer and the dialogs keep the focus inside, close on Escape (only the one on top) or the backdrop, and give the focus back; the drawer is `inert` while closed; the sort buttons have `aria-sort`; select-all is indeterminate when some are selected.
      - **Tests:** the rules and the lesson (Vitest); the page with MSW (the header, the cards, the signs map and its threshold, the table's filters, search, sort, selection and bulk cheer, the drawer, a cheer sent with its token fill and toast, the lesson for one sign and for two, copy and its failure, the test language); Playwright against the real server at 1280 and 390; and the comparison with the old page in Hebrew and the test language (the top, the table, the drawer, the cheer dialog and the lesson).
    - **Done, and how it differs from the plan above and from the old page:**
      - **Files:** `pages/teacher/DashboardPage.tsx` and `dashboard/`: `demo-class.ts` (the sample class and its numbers), `dashboard-state.ts` (the reducer, the filters and sort, the cheer rules), `lesson.ts`, `TodayCards`, `SignsMap`, `StudentTable`, `StudentDrawer`, `SideCards` (the funnel, the activity and the privacy card), `CheerDialog`, `LessonDialog`, `Plane`, `use-drawn.ts` (the bars growing on the frame after the page shows), `dashboard.css` (a copy, in the parity test) and `dashboard-extra.css` (the inline styles as classes).
      - **`Modal` moved** from `pages/teacher/educator-feed/` to `components/` (the feed's two dialogs import it from there), and gained `className` and `focus` (where the focus goes on opening). The Tab trap is `components/focus-trap.ts`, shared with the drawer.
      - **The unit's title** (the heading) comes from `GET /units/stranger`, loaded with the page by the route's loader, as the old page read it from its units file. The class is the demo class `c2`.
      - **Escape** closes only the dialog or the drawer the focus is in; the old page closed every one at once. A cheer sent from the drawer closes both, as before.
      - **The drawer** is `inert` while closed, keeps Tab inside, and gives the focus back to the student's name. The old one was only hidden with `aria-hidden`.
      - **Smaller accessibility changes:** the sort buttons' columns have `aria-sort`, select-all is indeterminate when some of those shown are selected, a student's initial in the table is `aria-hidden` (so the button is named by her name only), the lesson's copy button is disabled while it is prepared, and the privacy card's icon is decorative.
      - **The lesson dialog** has its focus on "close" from the moment it opens, so the card stays at its title when the lesson appears. The old page moved the focus there after the lesson was drawn, which scrolled the card down to its buttons. The comparison scrolls both cards to the top first.
      - **Nothing was added to the Hebrew texts.**
      - **Tests:** `demo-class` (checked against the numbers the old page's own code makes), `dashboard-state` and `lesson` in Vitest; `DashboardPage.test.tsx` (18 tests with MSW); `e2e/tests/dashboard.spec.ts` (4 tests, with the real server, one at 390 px); and 10 comparisons with the old page (the page, filtered with one selected, the drawer, the cheer dialog, the lesson, each in Hebrew and the test language). The comparisons scroll both pages to the top before the screenshot, as the feed's do.
11. [x] `<Buddy>`, the QueenB chat bee: her ready-made lines, hints and the safe chat. On the map, in the closet and in every stage page (the old stages loaded it through `stage-progress.js`), and not on the teacher pages.
    - **Plan (approved):**
      - **The files**, in `frontend/src/queenb/buddy/`:
        - `answers.ts`: the rules, no React. The safety check, the ready-made answer to a question, the suggested questions, the greeting, and a stage's hints. Chance and the hour come in as arguments.
        - `conversation.ts`: the conversation as a reducer. A message has an ID, who said it, its text, and for a safety reply which one it is. The old page kept the reply's buttons as an HTML string.
        - `buddy-context.ts` and `BuddyProvider.tsx`: how a page talks to her (below), and the conversation of this visit. In `RootLayout`, and light: no drawing and no CSS.
        - `Buddy.tsx` (the floating bee, what she says, the idle hint), `BuddyChat.tsx` (the panel) and `LazyBuddy.tsx`. She is loaded after the page, as a bundle of her own, and a page works without her when that bundle fails to load.
        - `buddy.css`: the CSS string of `buddy.js`, the same rules, with a parity test against the string as for `stage-queenb.css`. Anything new goes in `buddy-extra.css`.
      - **The content:** the rest of `queenb-lines.js` (`greetings`, `hints`, `otherUnits.hints`, `stageFinished`, `praise`, `welcome`, `suggestedQuestions`, `answers`, `noStageHint`, `noAnswer`, `safety`) goes to `content/he/queenb.ts`, typed, and the parity test then covers the whole section.
      - **Where she is:** the map, the closet and `StageRoute` render `<LazyBuddy>` with the place, and a stage with its unit. On a phone, in stages 2 to 4, she sits in the header as before (`bd-docked`): `StageHeader` gets an empty slot after the title (`display: contents`, so it takes no room), and she is drawn into it with a portal.
      - **Pages tell her what happened; she does not watch the DOM.** The old one read the page's classes with two `MutationObserver`s on the whole `<body>`. Instead:
        - `GameMessage` (stage 2) and `Feedback` (stage 4) report a right or wrong line. She changes her face, praises one right line in four, and gives a hint after two wrong ones, at most one every 20 seconds.
        - `<QueenBEnding>`, which every stage's end already has, reports that the stage is finished.
        - The hint after 45 seconds without a touch or a key: only while a game is on, the chat is closed and the tab is visible, so no timer runs otherwise. Stage 3 turns it off, as before.
      - **The safe chat:**
        - Each message goes through the safety check before anything else: self-harm, then danger, then personal details. The words are always checked in Hebrew as well as in the page's language. On the old page the test language also turned the safety words into pseudo text, so a Hebrew message was not recognised there.
        - Nothing in `queenb/buddy/` imports `api/`, and no message is logged or put in an address. The call buttons are `tel:` links.
        - The AI prompts and `window.claude` are not ported. The `buddy.prompt.*` texts stay unused in `he.json` until phase 8, since the parity test compares the whole file.
      - **Keyboard and screen readers:**
        - The bee is a button. The panel is a dialog named `buddy.chat.label`, without a dark backdrop, as before, so `Modal` does not fit; Tab stays inside with `focus-trap.ts`.
        - Focus goes to the text field, and back to the bee on closing. Escape closes only the chat, not a drawer or a pause card behind it.
        - Keys pressed in the chat do not reach the games. Without this, stages 2 and 3 would take the space key, and stage 2 letters such as "a", while she types.
        - New messages are in a polite live region (`role="log"`).
      - **The waiting items this step closes:**
        - Stage 4: `body.playing` is set while flying, which hides her on narrow screens (the CSS is already in `swarm.css`). Opening the chat pauses the game; it stays paused, with its card, when the chat closes.
        - Stage 2: her hints, from the unit's `s2.hints` or the general ones. The other stages get theirs the same way (`s1.hints`…).
        - Stage 1: the hint button and "ask QueenB" on the board also make `<Buddy>` say the guiding question.
        - The comparisons: the rule that hides `.bd`, `.bd-say` and `.bdp` in the old pages goes, so every student comparison includes the bee. Only her bubble, which comes and goes by timers, stays hidden on both sides, except in her own scenarios.
      - **Differences from the old page:** the `.dot` on the bee is not drawn (nothing ever turned it on; its CSS stays, for the parity test). Other games do not pause when the chat opens, as before.
      - **Tests:**
        - Vitest: the rules (every safety word and pattern, the order, each answer, the hints of a rich unit and of one in the template), the reducer, and the component: the safety replies, no request while chatting (MSW records them all), nothing written to storage or the address, the focus, Escape and Tab, the lines on the map, in the closet and in a stage, the idle hint and its timer with the tab hidden. On the pages: stage 4 pauses, stage 1 says the question, two misses in stage 2 give a hint.
        - Playwright (`e2e/tests/buddy.spec.ts`): the map, the closet and stage 4, at 1280 and at 390, with no request to the API from the chat; typing with spaces in stages 2 and 3; and at 390, that she does not cover the controls of any stage. No shared state changes, so no new project in the Playwright config.
        - Comparisons, in Hebrew and in the test language: the map closed, open and after a safety reply, stage 1 closed and open, and stage 4 at 390 px with the bee in the header. 12 more.
    - **Decided before building (the team's answers to the plan's four questions):**
      1. **The chat is kept in memory only**, not in `sessionStorage`: a reload starts a new chat, and what a child writes is never stored by the browser.
      2. **Both lines on both safety replies:** 1201 and 105, the one that fits the message first, then "how do I tell an adult?".
      3. **The old safety list as it is, plus seven phrases of the team's** (`אני מפחד`, `אני פוחדת`, `מרביצים לי`, `הרביצו לי`, `פגעו בי`, `מאיימים עליי`, `מכים אותי`), in a file of their own (`content/he/safety-words-unreviewed.ts`) for the 105 reply. **They have not been reviewed: the chat must not go to children before Sara and a professional approve this list and the old one** (open item in `docs/todo.md`). Each phrase has a test that it gets the safety reply.
      4. **The note under the chat ("QueenB is an AI character") stays for this step**, although her answers are ready-made. A human writes a correct one (open item in `docs/todo.md`).
    - **Done, and how it differs from the plan above and from the old page:**
      - **Files** (`frontend/src/queenb/buddy/`): `answers.ts` (the safety check, her answers, the greeting and the hints), `conversation.ts` (the reducer), `buddy-bus.ts` (how a page and the bee talk), `buddy-context.ts`, `BuddyProvider.tsx`, `use-buddy.ts` (the hooks pages use), `LazyBuddy.tsx`, `Buddy.tsx` (the bee, her bubble, the hints), `BuddyChat.tsx` (the panel), `use-phone.ts`, and `buddy.css`, a copy of the old CSS (the parity test compares it with the string in `buddy.js`; there is no extra file). The rest of `queenb-lines.js` is in `content/he/queenb.ts`, and the parity test now covers the whole section, regular expressions included.
      - **Loaded after the page.** `RootLayout` has the provider and `<LazyBuddy>`, which loads her bundle (drawing, chat and CSS) when the first page that has her says it is there. The first page never waits for her, a bundle that fails to load leaves the page as it is, and the teacher pages never load her.
      - **Pages say where they are:** the map and the closet (`useBuddyPlace`), and `StageRoute` for every stage (`useBuddyStagePlace(unit, stage)`), so no stage page has it. The idle hint is off in the time machine.
      - **Pages tell her what happened, with events:** `GameMessage` (stage 2) and `Feedback` (stage 4) say a right or a wrong line, `<QueenBEnding>` says the stage is over, and stage 1 says its guiding question (on "hint" and on "ask QueenB"). She no longer reads the page's classes with `MutationObserver`s. The stage 3 `.cap` observer is not ported: the new time machine has no such captions.
      - **The waiting items are done:**
        - Stage 4 sets `body.playing` while flying (the CSS was already in `swarm.css`), and pressing her bee or her bubble pauses the game, which stays paused when the chat closes.
        - Stage 2 and the other stages have her hints (the unit's own or the general ones).
        - Stage 1's question is in her bubble too.
        - The comparisons with the old pages no longer hide her.
      - **On a phone** in stages 2 to 4 her bee is in the header: `StageHeader` has an empty `<div class="bd-slot">` (`display: contents`, so it takes no room) and she is drawn into it with a portal; `html.bd-docked` is set while she is there, as before.
      - **Safe by design, checked by tests:** nothing in `queenb/buddy/` imports the API; a Vitest test counts every request while the chat is used (none), and that nothing is written to `localStorage`, `sessionStorage` or the address; a Playwright test does the same in a real browser. The call buttons are `tel:` links.
      - **The safety words are always Hebrew.** On the old site the test language made them pseudo too, so a Hebrew message was not recognised there. The replies are in the page's language.
      - **Keyboard and screen readers:** the bee is a button (`aria-haspopup="dialog"`); the chat is a dialog with a label, Tab stays inside, focus goes to the field and Escape closes it and gives the focus back to the bee; messages are in `role="log"`. Keys typed in the chat (and on the bee) do not reach the page: stage 2's keys and the space key of stage 3 are not taken while she types.
      - **No timer runs unless it can matter:** her face, bubble and hint timers exist only while there is something to show; the 45-second hint timer is armed only in a stage with a game on, with the chat closed and the tab visible, and is cleared when the tab is hidden. QueenB's drawing changes only when her face does.
      - **Differences from the old page:**
        - The chat is in memory (decision 1), and both lines are offered on a safety reply (decision 2).
        - The `.dot` on the bee is not drawn: nothing ever turned it on. Its CSS stays, for the parity test.
        - The bubble that comes with her greeting is a `role="status"` element, as before, so the tests find the toasts by their id.
        - The old page started the chat's focus after 60 ms; the new one after the next frame.
        - The page's stage 3 does not give an idle hint.
      - **No new Hebrew text.** The `buddy.prompt.*` texts stay in `he.json` (the parity test compares the whole file) and are deleted with the old site in phase 8.
      - **Tests:** the rules and the reducer in Vitest (`answers.test.ts`, `conversation.test.ts`); the component with MSW (`Buddy.test.tsx`: the chat on the map, in the closet and in a stage, the safety replies and each added phrase, no request and nothing saved, focus, Tab and Escape, keys not leaking, the greeting, the idle hint with a fake clock and with the tab hidden), her reactions (`Buddy.reactions.test.tsx`), the pages (`Buddy.pages.test.tsx`, plus stage 1's question and stage 4's pause in their own tests); Playwright against the real server (`e2e/tests/buddy.spec.ts`: the map, 1280 and 390, the safety reply and no request, the keyboard, the closet, stage 4 pausing, stages 3 and 4 on a phone with the bee in the header, and at the bottom of four pages that the bee covers no button); and 14 comparisons with the old page, in Hebrew and the test language (the map with the chat open, after an answer, and on a phone; the closet and stage 1 with it open; stage 4 on a phone, with her bee in the header and with the chat open). The bubble is out of every comparison, on both pages, as it comes and goes by timers.

**For each page:**

- [ ] The texts come from `t()` and the content files, and the data from the API. Nothing comes from `localStorage` except the language.
- [ ] Markup that today is built as HTML strings becomes JSX.
  - A fixed inline `style="…"` becomes a class, in a small CSS file next to the page's copy of the old CSS (`map-extra.css`).
  - A value computed while the page runs (a width, an offset) stays a style or a CSS variable, as is usual in React.
- [ ] The page's CSS is a copy of the old file, and a test checks that the copy has not changed. Changes go in the extra file, so the copy can be compared with the old one until phase 8.
- [ ] The markup keeps the classes and the ids the old CSS selects, so the CSS works as it is.
- [ ] Stages 2, 3 and 4 (canvas, three.js, timers) first move whole into a component that starts them in `useEffect` and cleans them up when the page closes. They are split into smaller components in later pull requests, each one compared again; doing both at once is how ports break.
- [ ] Component tests (Testing Library, MSW) for what the page does: what it shows from the API, what it sends, and the locked and empty cases.
- [ ] A Playwright test of the page's main path (finish the stage, see the XP saved).
- [ ] A screenshot comparison with the same page in `legacy/`, in Hebrew and in the pseudo-language, with the same data on both sides:
  - Playwright also serves `legacy/` as static files (`e2e/legacy-server.ts`, no new dependency).
  - The test saves the same player in the old `localStorage` and through the API.
  - It takes both screenshots with the animations stopped, and compares them with `pixelmatch`.
  - A failure saves the two images and the difference.

Decided before starting:

- **The ported pages stay in `legacy/` until phase 8**, which deletes the folder whole. The plan first said each page leaves `legacy/` with its port, but:
  - the screenshot comparison needs the old page;
  - the old pages link to each other (every stage links back to `index.html`), so deleting one would break the others.

  In phase 8 the comparisons become ordinary Playwright screenshot tests (`toHaveScreenshot`), with the screenshots of that day as the baseline.

- **No branch per page.** The whole plan goes in together, in one commit, so the pages are not split into branches of their own.
- **`stage-1-generic` is ported only for units in the template.** Its built-in story (Noa, Dani, his profile and the image search) shows only when the old page is opened directly with a rich unit. The new app never does that: the stage route sends a rich unit to `stage-1`. Its CSS is still copied whole, for the parity test.
- **The "other units" list on the map is ported hidden, as it is today** (`<section class="more" hidden>`, and no code shows it). Whether to show it is a product decision, not part of the port.

Decided along the way (steps 0 to 2):

- **The QueenB drawing test compares trees, not text.** It runs in the Node test project (`frontend/test/queenb-parity.test.tsx`), because Vite rewrites `new URL(…, import.meta.url)` in browser-mode tests, and the legacy loader uses it. It checks every item, every expression with every eye and lash, every crop, and the wing angles. It fails when one attribute of one item changes.
- **Two accessibility fixes on top of the port:**
  - A QueenB drawing inside a button or a link is `decorative` (`aria-hidden`). The old one was always `role="img"` named "QueenB", so every closet item's button was called "QueenB crown".
  - The closet's tabs are a WAI-ARIA tab list. Only the selected tab is in the Tab order, and the arrow keys move in the direction of the text.
- **In the test language, the ready-made units are made pseudo too** (`useUnitContent`), as the old site's `Content` made them. A teacher's own unit is shown as written. The screenshot comparison found this.
- **A change that could not be saved shows a toast** (`SaveErrorToast`, `app.saveFailed`, a new Hebrew text to review). The optimistic update has already put the old data back.
- **Overlapping changes to the player** (dressing QueenB quickly) only touch the cache from the last one to finish, which fetches the player again. An earlier answer could otherwise undo a later change on screen.
- **The map and the closet load the player and the scores in their route's loader**, in parallel with the page's code (`queryClient.query(…).catch`). An error still shows on the error page, when the page reads the query.
- **A current unit that no longer exists** (gone with a reset of the data) gives way to the default unit, as on the old site (`currentUnitQuery`), instead of the error page.
- **The onboarding dialog takes focus when it opens and gives it back when it closes** (to "meet again", when that opened it).
- **A stage is done when it has a score.** The old map counted a stage as done only when its XP was above 0, but its progress bar counted every saved stage.
- **The screenshot comparisons:**
  - 8 in steps 0 to 2: the map on the first visit, for a new player and with progress, and the closet, each in Hebrew and in the test language.
  - Up to 0.2% of the pixels may differ, for anti-aliasing; all pass well under that.
  - The old pages' QueenB chat button was hidden in them until `<Buddy>` was ported (step 11); they include her now.
- **Test helpers:**
  - `mockStudentApi()` is a small stateful fake of the player's API for MSW, and records what a page sends. It keeps the best score of a stage, as the server does.
  - jsdom gets a `ResizeObserver` and the scrolling functions it lacks.
  - `findBy…` and `waitFor` wait up to 10 s, as lazy pages under the full parallel run take more than the default second; the first test of a page's file also waits for the page's code to be built. A test may take up to 20 s (5 s before step 3c, when the stage tests began to fail under load).

Decided along the way (step 3a):

- **`isRichUnit()` is in `@beesafe/shared`**, a type guard: the map and the stage route each had their own copy, and a stage page for the template needs the unit narrowed to read its `s1`. `stagePath()` builds a stage's address in one place.
- **A stage's XP is also kept in a ref** (`useStageXp`), so the end saves the XP of the same step (the 50 of the end added), not the value of the last render.
- **The stage route loads the player and the scores with the unit**, as the map does, for QueenB's look and for the unlock comparison.
- **jsdom has no `showModal()`.** The test setup opens and closes a `<dialog>` as a browser does. What only a browser does (the page behind it inert, Escape) is tested in Playwright.
- **The test unit `bully` is in the template**, as on the server, with stage 1 and 2 content. The test data had it as rich.
- **The screenshot comparisons are 12 now**: also stage 1 of a unit in the template, its brief and the phone's home screen, in Hebrew and in the test language.
- No new Hebrew texts in this step.

Decided along the way (step 3b):

- **The stage header says "Unit: …"** (`units.heading`), as every old stage page did. Step 3a showed only the title; the difference was small enough to pass the screenshot comparisons, and the feed's lock screen in the test language went over the limit. The title keeps its own language attributes, on a `<span>` inside the heading.
- **The board shows at once when it opens.** Its `visibility` is in a transition, so in a real browser it was still hidden when focus moved to ×, and the browser refused the focus. Opening, `visibility` no longer waits; closing, it still waits for the slide out. jsdom has no transitions, so only Playwright found it.
- **`#fixDone` stays disabled after the end.** On the old page it came back, and each click added the end's XP again.
- **Files hold either components or the rest**, for fast refresh: the flight's path is `kit/flight-path.ts`, the lock keys are in `screen.ts`, and the apps' icons are in `feed-app-icons.tsx`.
- **The empty place on the lock screen has its own key.** It was keyed by its index, 9, the same as the key "9".
- **The parity test runs the old drawing code with `node:vm`**, not `new Function`.
- **The unlock dialog is awaited past its delay** (`UNLOCK_DELAY_MS`) in the component tests. The test of the generic page waited only the default second, and sometimes failed under load.
- **The screenshot comparisons are 22 now**: also the feed's brief, home screen, lock screen, Pixo and the fixing screen, in Hebrew and in the test language.
- No new Hebrew texts in this step: all of them come from the old page and its content.

Decided along the way (step 3c):

- **Each card's text is checked against the old page, item by item.** A Playwright test puts every item of every screen, both search results and every witness's answer on the board, on both pages, and compares the cards' source, text and picture. They are all the same, so building the text from the content gives what the old page read from the screen.
- **The board is kept in a ref too** (`useCaseBoard`), as the XP is (`useStageXp`). Two changes before React renders, such as two quick clicks, each build on the one before; a handler that read the rendered board would lose the first.
- **`useSaveStageState(unitId, key)`** takes the unit and the key, so its mutation can have a `scope` (one save at a time, in order) and a `mutationKey`. After the last save of a burst, the saved value is fetched again. A test holds the first answer and checks that the second save waits for it.
- **The image search's buttons are told apart by their place, not their drawing.** Two of Noa's photos are the same drawing (`sunset`): with the drawing as the React key, React logged a duplicate key, and both buttons showed as pressed. The old page pressed only the one clicked.
- **Focus goes back to "witness questioning"** when the witnesses close while focus is in them (their button or Escape). On the old page it was lost with the hidden panel.
- **The lock keypad's keys** (`LOCK_KEYS`) moved to `kit/lock-keys.ts`, as both stage 1 phones use them.
- **`e2e/tests/stage-1.spec.ts` is now this page's test**; the generic page's became `stage-1-generic.spec.ts`, after its page.
- **An explanation is checked against both cards still on the board.** A card of the question taken off meanwhile closes the question, so no link is made with a card that is not there; the old page made one.
- **The screenshot comparisons are 30 now**: also this page's brief, home screen, lock screen, and a board with five cards of different kinds and a link, in Hebrew and in the test language.
- **The stage route loads what a stage page saved with its unit** (`stageStateKeyOf`: `case` for this page, `worlds` for stage 2 later), so the page does not ask for it only after its code has loaded.
- No new Hebrew texts in this step: all of them come from the old page and its content.

Decided along the way (step 4):

- **The clock is its own component** (`Clock`), with its own `requestAnimationFrame` loop, so only it draws again on each frame, not the page. It reads `performance.now()` on each frame, the scale of its deadline, so a test can move the time forward. Its state says what it shows: ready (full), running, up (empty, and the dialog) and off (∞).
- **Reading the time is in small functions** (`deadlineIn`, `msUntil`). The React Compiler's purity rule flags `performance.now()` written in a component's body, even inside an event handler.
- **The time-up dialog is a native `<dialog>`**, as the unlock dialog is: the browser makes the page behind it inert, Escape continues, and focus goes back to the card it was on. On the old page it was a `<div>` with `aria-modal`.
- **The download is a real one**: a PNG through `<a download>` and an object URL. The old page only downloaded through `window.claude`; without it, it always showed the image to save by hand. That image is now shown only when the browser cannot make the file.
- **The certificate's drawing is compared call by call** with the old `drawCert()`, on a context that records them, in both directions; and on screen, in the comparison of the certificate.
- **The tests in `frontend/test` have the browser's types** (`lib: DOM`), since they import the app's code to compare it, and that code names a canvas context.
- **The test unit `bully` has stage 5 content** (eight pairs, no skills), so a unit in the template is tested with its own pairs.
- **The comparisons can fix chance and time** (`fixedChance`): the same `Math.random` on both pages, so the deal and QueenB's line are the same, and Playwright's clock, so the time runs out the same way and neither page gets a bonus. The screenshot comparisons are 36 now: also stage 5's brief, board and certificate, in Hebrew and in the test language.
- No new Hebrew texts in this step: all of them come from the old page and its content.
- **The end-to-end tests no longer fail under load** (150 of 150, the whole suite three times over, twice):
  - **They run on the production build** (`vite build`, then `vite preview`, which sends `/api` on as the dev server does). They test what is deployed, and the dev server's Node crashed on Windows under the full parallel run (0xC0000409).
  - **A screenshot waits for the pictures too**, not only the fonts: a picture that loads late moves what is under it.
  - **Each comparison waits for its own last change:** the map for the button's focus, which the old page gives 100 ms later; the board for the last flying item, with the phone's screen scrolled back to the top.
  - **The comparisons that play a whole stage on both pages get three times the time** (`slow`).
  - **The drag in stage 1 is done with the mouse in steps**, as Playwright's documentation advises, once the phone's screen has stopped moving.

Decided along the way (step 5):

- **The pictures are in two files**, not the planned `queenb-sprites.ts`: `SpriteSheet.tsx` draws the six `<QueenB>`s in a hidden element, and `sprites.ts` turns them into canvases. A component file holds only components.
- **The canvas measures text with its own context** (`measure-text.ts`), made once, the first time it is needed. Without a canvas it guesses from the length; tests pass their own measure to the game.
- **The arena reads the theme's colours on its next frame**, not when the theme changes: the page sets `data-theme` in its own effect, which runs after the arena's.
- **`useStageXp` has `set`**: collecting gives a share of 80 XP, not a fixed step, so the page sets the XP and does not add to it.
- **The actions and the lesson carry their own language attributes**: a unit's `s4` is in the unit's language, the general set in the content's.
- **The game is driven by its events through a ref**, updated after each render: it is made once per game, and calls the newest handler.
- **The comparisons can pause Playwright's clock** (`frames`), so both pages draw the same frames:
  - Each page gets its own browser context, as Playwright's clock goes on from one page to the next in the same one.
  - Both pages say "fly!" at the same moment of their clock (5 s), and the new app's data, loaded with timers, is waited for by running the clock 50 ms at a time.
  - The friend's spot for a click comes from the fixed chance (`e2e/support/swarm.ts`, shared with `stage-4.spec.ts`).
- **The test unit `bully` has stage 4 content** (a friend who is a boy, six helpful actions, four harmful, its own lesson), so a unit in the template is tested with its own friend.
- **jsdom gets `setPointerCapture`**, which does nothing there.
- **The screenshot comparisons are 46 now**: also stage 4's brief, the brief in the dark theme, the ready card, the flight after a few seconds, and the end, in Hebrew and in the test language.
- No new Hebrew texts in this step: all of them come from the old page and its content.

Decided along the way (step 6):

- **three.js stays at 0.128.0**, as planned, with its own types (`@types/three` 0.128). Some of today's API is missing there (`removeFromParent`), so the code uses what that version has.
- **Everything three.js makes is let go** (`Disposer` in `three-kit.ts`): a world's scene when the next one is built, the map, the skies and the renderer when the page closes.
- **QueenB's pictures:** what turns a `<QueenB>` into a picture is shared (`queenb/picture.ts`, used by stage 4's `sprites.ts` too); each page draws its own hidden `<QueenB>`s (`BeePictureSheet.tsx` here), as they need different looks.
- **The game lives as long as the page**, made once, and steps from the moment the page opens, as the old page's loop did. A new run (`newRun`) and the level's plan (`setPlan`) change it in place, and the page listens to its events through `listen`, set after each render.
- **What changes on every frame is kept outside React** (`FrameStore`, read with `useSyncExternalStore`): the HUD and the bubble render again only when what they show changes. The ring and the bubble's place are set on the element.
- **Whether the browser can draw 3D is asked once** (`KingdomView.isSupported()`), before the first render; the old page found out when it failed.
- **Fixes on top of the port:**
  - The sky clears when the boss is weak enough (`>= 45`), not only at exactly 45, which a big hit could jump over.
  - The boss's place starts set; on the old page it was `undefined` until the first frame.
  - "Try again" shows once when the last heart is lost.
  - The shake of the screen when hurt waits for reduced motion, as stage 4 does.
  - A game's line is in a live region, so a screen reader reads it.
  - The cards (`kit/GameCard.tsx`, moved from stage 4 with `kit/reduced-motion.ts`) put the focus on their first button; the old stage 2 left it where it was.
  - The empty warning sign is left out, and the grey cases are chosen by level (`forLevel`).
- **Not ported:** the wings' empty dummy objects, which drew nothing.
- **The test setup gives jsdom** `HTMLCanvasElement.getContext` (null, so "no WebGL") and `Element.animate`. The moves the game's tests and the page's tests share are in `src/test/kingdom-moves.ts`.
- **The end-to-end tests do not play a world to its end**: that takes a player who can play. Finishing, the worlds saved and the end are tested on the page with the game driven. Playwright tests the map with saved worlds, the keys, the lens, the bubble, falling and "try again".
- **WebGL in the end-to-end tests:**
  - The browser draws it in software, slowly, and several pages drawing at once starve each other until a canvas comes out black.
  - So the tests that draw it are tagged `@webgl` and run in a Playwright project of their own, one at a time, beside the rest.
  - They are marked slow, and `stage-2.spec.ts` uses a small screen.
  - On GitHub (CI), which has no graphics card either and runs one test at a time, the WebGL tests get 6 minutes (`timeout` 120 s, marked slow), and the 3D comparisons with the old site are tagged `@webgl-compare` and left out: there they took over half an hour. They run on a computer before each commit, and go with `legacy/` in phase 8.
  - The paused clock now stops 5 s after it starts, not 1 s: on a busy machine more than a second could pass between the two, and Playwright refused to go back.
  - Both pages are lined up on the moment their brief shows, found 4 ms at a time, well under a frame: found a frame at a time, a world could come out one frame apart.
- **The screenshot comparisons are 56 now**: also stage 2's brief, the world map, and the garden, the night and the boss after a few seconds, in Hebrew and in the test language. The worlds match the old page pixel for pixel, lens included, on three.js 0.128.
- No new Hebrew texts in this step: all of them come from the old page and its content.

Decided after step 6 (2026-12-15):

- **`client/` is now `frontend/`, and `server/` is now `backend/`** (packages `@beesafe/frontend` and `@beesafe/backend`; `npm run dev:frontend` and `dev:backend`), the names the team uses. Nothing inside them changed. The backend's `CLIENT_ORIGIN` setting keeps its name: it is the usual name for the origin CORS allows, and an `.env` already written keeps working.
- **Stage 3 is the new time machine** (step 7 above), not a port of the old page.
- **The games' code is named after the games, not their stage numbers**, since the order of the games will be chosen per unit and the unit is going from 5 games to 4. The pages, their folders, CSS and tests: `phone-investigation` (stage 1, with `phone-feed` and `phone-generic` for the other units), `bee-kingdom` (2), `time-machine` (3), `swarm` (4), `memory` (5); the content files and sections the same (`content/he/bee-kingdom.ts`, `useContent('beeKingdom')`). The numbers stay where they are an address or saved data: the URL, a unit's `s1`–`s5`, the saved progress, the text keys (`stage2.*`, renamed in phase 8 with the old site gone), and the comparisons with the old pages in `legacy-compare.spec.ts`.
- **`main` is merged in, with PR #3** (`CLAUDE.md`, the team's decisions, the idle hint) **and PR #4** (stage 1's photos). Git paired some of the old site's files with their copies in `frontend/`, so #4's changes were put in both by hand, and the ported stage 1 follows it:
  - The four drawings are gone. The phone's photos come from the public `phone-images` bucket of the team's Supabase project (`phone-investigation/phone-images.ts`, as `imageUrl()` on the old page); without a network the stage runs without them.
  - A chat can have a profile photo (`photo`), on its row, its card and its title; Dani's photo is one of them (`danisPhoto`).
  - The gallery has the bucket's photos, and the image search finds Dani's photo in an ad.
  - The parity tests run the old `DANI_PHOTO` with `esc()` and `imageUrl()` from the old `utils.js`. The Playwright drag drops near the top of the board, which is in view: the board is now taller than the window, and scrolling to its middle cancelled the drag.

### Phase 8: finish (on the branch `fullstack-setup`)

**Status: done on 2026-12-16**, approved on 2026-12-15 with the recommendations of 8.8. Added on approval:

- Every old-page comparison runs once more right before the commit that deletes `legacy/`, and the result is written in 8.7.
- The flaky `npm run check` failure is in `docs/todo.md` with its symptom, and is not hidden by retries.
- Shira is told about the 36 unused time machine texts before they are deleted (Adi tells her).
- The Hebrew line in the unit schema changes only after Adi has seen the new wording.

The old site is deleted, what still leans on it stands on its own, and the docs describe the app as it is. Users see no change.

The order matters: **the text keys are renamed while `legacy/` is still there**, so the parity tests and the screenshot comparisons prove that the rename changed no text. The old site goes only after its last job is done.

#### 8.1 What still uses `legacy/`

| What                                                                                                                                                       | What happens               | Why                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/test/legacy-parity.test.ts` (texts, content, fonts, images, CSS)                                                                                 | Delete                     | It compares two copies. With one copy there is nothing to compare                                                                                                                                                                                                                   |
| `frontend/test/`: `certificate-parity`, `feed-art-parity`, `phone-investigation-art-parity`, `queenb-parity`, and their helpers `css.ts` and `svg-tree.ts` | Delete                     | They run code cut out of the old pages                                                                                                                                                                                                                                              |
| `shared/test/legacy-parity.test.ts`                                                                                                                        | Delete                     | The same. `problems.test.ts` already checks every broken unit against a written expected result, and `upgrade.test.ts` the upgrades                                                                                                                                                 |
| `shared/test/fixtures/legacy-site.ts`                                                                                                                      | Replace                    | **Five other files in `shared/test` take their units from it**, so they would stop working. New `fixtures/ready-units.ts`, with the same `bully()`, `readyUnits` and `templateUnits`, read from `backend/content/he/units.json` (two frontend tests already read `backend/content`) |
| `backend/test/legacy-content.test.ts`                                                                                                                      | Delete                     | `backend/content/he/` becomes the only copy. `ready-content.test.ts` already checks that every unit fits the template                                                                                                                                                               |
| `e2e/tests/legacy-compare.spec.ts`, `e2e/support/compare.ts`                                                                                               | Delete, keep the scenarios | The 49 scenarios are useful without the old site. They move to `e2e/support/scenarios.ts`, and `screens.spec.ts` uses them (8.2)                                                                                                                                                    |
| `e2e/legacy-server.ts`, its `webServer` entry, and the `@webgl-compare` tag                                                                                | Delete                     | Only for the comparisons                                                                                                                                                                                                                                                            |
| `legacy/tests/` (10 files)                                                                                                                                 | Delete, port four guards   | Most test old code, or have a new version already. The four guards that would be lost are in 8.2                                                                                                                                                                                    |
| The `no-hardcoded-text` rule                                                                                                                               | Keep                       | It already runs on `frontend/src`. Only the ESLint block for `legacy/` and one comment in the rule go                                                                                                                                                                               |
| Root scripts                                                                                                                                               | Keep as they are           | None names `legacy`: `npm test` runs every workspace, so the old tests leave with the workspace                                                                                                                                                                                     |
| `.github/workflows/check.yml`                                                                                                                              | Keep                       | It has no step for `legacy/`. The e2e job gets shorter: 99 of its 141 tests are comparisons (the 8 in 3D are already left out there). One run today was cancelled after 25 minutes, which is its limit                                                                              |
| `shared/scripts/unit-docs.ts` and `docs/unit-template.md`                                                                                                  | Change                     | The text it writes sends people to `legacy/` in two places                                                                                                                                                                                                                          |
| `legacy/README.md`                                                                                                                                         | Move what is still true    | `CLAUDE.md` and `docs/todo.md` send people to its "Adding a game" and "Changing the template", which the move to 4 games needs. Also the rules for texts, direction and languages                                                                                                   |

#### 8.2 What we lose, and what replaces it

**What we lose.** The comparisons and the parity tests are the only proof that the new pages match the old ones. After this phase nobody can run that proof on new code. It is also the only automatic check of how the pages look: the other 42 Playwright tests check what the pages do, and would not notice a wrong color or a broken layout.

**What keeps the proof:** one last full run, the 3D comparisons included (they do not run on GitHub), with the result written here. Then a tag, `old-site`, on the last commit that has `legacy/`. Anyone can check it out and run the comparisons again.

**What replaces them:**

1. **`screens.spec.ts`: the same 49 scenarios in both languages, run by hand** with `npm run test:screens`. It compares with Playwright's own `toHaveScreenshot`, against screenshots made on the same computer and not kept in git:
   - Before a change: `npm run test:screens -- --update-snapshots`. After it: `npm run test:screens`.
   - It suits a change that must not be seen, such as a refactor or a library update. The rest of this phase uses it.
   - **It does not run on GitHub, so it protects only whoever runs it.** Why not in git: fonts are drawn differently on Windows and on GitHub's Linux, so the files would have to be made on GitHub, and the design and the move to 4 games are about to change most of them.
2. **Guards from `legacy/tests/` that the new code lacks.** The new CSS passes the direction rules today (checked); it is only that nothing would check it any more.
   - `frontend/test/css-direction.test.ts`: a rule fixed to the left or the right is marked, in every CSS file. Today only the copies are covered, through the parity test; the `-extra` files and `time-machine.css` are not.
   - `frontend/test/fonts.test.ts`: every font file exists and has a licence, and every alphabet of a family has the same weights.
   - `frontend/test/texts.test.ts`: the text keys (8.4).
   - One test in `content.test.ts`: QueenB has a map line for every stage.

Not replaced: the checks that the content, the drawings and the certificate equal the old ones. From here on, a change in them is a decision, not a mistake to catch.

#### 8.3 Deleting `legacy/`

- The folder (112 files, about 2 MB) and its workspace entry in `package.json`, then `npm install` for the lockfile.
- `eslint.config.mjs`: the three blocks for `legacy/` and the ignored vendor folder. `globals` stays; the other blocks use it.
- `.prettierignore` (nothing else is in it), and the vendor lines in `.editorconfig` and `.gitattributes`.
- `e2e`: `pixelmatch`, `pngjs` and `@types/pngjs`. No other package has a dependency only for the old site; `three` and `i18next` are the frontend's own.
- `frontend/tsconfig.node.json`: the browser types and JSX are there only for the parity tests.
- `.git-blame-ignore-revs` stays: `git blame` fails for anyone who set it up if the file is gone.
- `PlaceholderPage.tsx` and its text `app.notPortedYet`: nothing has used them since step 7.
- **Comments:** about 80 files explain themselves by old files ("as `finish()` in `stage-2.js`"). Each comment keeps what it says about the code and loses the pointer. Where the old behavior is the reason for something, the reason stays, in plain words.

#### 8.4 The text keys

| Today             | After                  |
| ----------------- | ---------------------- |
| `stage1.*`        | `phoneInvestigation.*` |
| `stage1Feed.*`    | `phoneFeed.*`          |
| `stage1Generic.*` | `phoneGeneric.*`       |
| `stage2.*`        | `beeKingdom.*`         |
| `stage3.*`        | `timeMachine.*`        |
| `stage4.*`        | `swarm.*`              |
| `stage5.*`        | `memory.*`             |

- The names are the content sections' names (`useContent('beeKingdom')`), in camelCase as every key is.
- `stage.*` stays: it is what all the stages share ("stage 2 of 5", the levels).
- The phone games share some texts: `phone-feed` uses 16 of `stage1.*` and 5 of `stage1Generic.*`, and `phone-generic` 2 of `stage1.*`. They keep doing so under the new names. Moving them to a section of their own is not needed for the rename.
- No Hebrew value changes in the rename.

**Texts to delete.** The four `buddy.prompt.*`, as planned. But they are not the only ones: **67 of the 892 keys are not used anywhere**, the four included: 36 of the old time machine, 12 of create-unit and 4 of the dashboard (the AI prompts and their messages), and 11 others. The old guard never found them, because the old pages use them.

**What checks the keys afterwards:**

- TypeScript, as today: a key that does not exist is a type error, also when part of it is a variable.
- `texts.test.ts`, from the old `i18n-guard`: every key in `he.json` is used; only keys that end in `Html` have tags, and only simple ones; and every language file has the same keys and `{{values}}` as Hebrew, for when a second language comes.
- The Hebrew wording itself is checked by nothing but a person in review.

#### 8.5 README and docs

- **README**, rewritten for the app as it is. It still says that the site that works is in `legacy/`, and that only the map and the closet are ported.
  - The architecture: the packages, the way of a request through the layers, where the data is, how a page gets its data.
  - How to run, test and build.
  - How to add **a page**, **an endpoint** and **a repository**: each a short list of steps with the real files of an existing example.
  - From `legacy/README.md`, updated to the new code: adding a game, changing the unit template, changing content, and the rules for texts, direction and languages.
- **`docs/` status lines:** `fullstack-plan.md` (its first line still says phase 7 is at step 3), `language-support-plan.md` (done on the old site; now in the README), and one line in `decisions.md` and `todo.md` that says what each file is and that it is kept up to date. `unit-template.md` is generated, and its header already says so.
- **`CLAUDE.md` and `docs/todo.md`** point to `legacy/` and to `locales/he.js`. They are in Hebrew, so the new wording is shown for review before it goes in.

The plans keep their mentions of `legacy/`: they are history.

#### 8.6 Final checks

| Check                   | Today                                                                                                                                                                                  | To do                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `localStorage`          | **Two uses, not one:** the language (`choose-lang.ts`) and the player's ID (`api/player-id.ts`)                                                                                        | The ID has to stay until login: without it every visit is a new player. An ESLint rule forbids browser storage everywhere but in these two files |
| `window.claude`         | None outside `legacy/`                                                                                                                                                                 | Check again at the end                                                                                                                           |
| `any`                   | None. ESLint's strict rules forbid it. One `@ts-expect-error`, in a test that needs a wrong key                                                                                        | Check again at the end                                                                                                                           |
| Secrets in git          | None found, in the files or in the history (searched for common key patterns, private keys and `.env` files; not a full scanner). The Supabase address in `phone-images.ts` is public  | Check again at the end                                                                                                                           |
| Data in git             | **`backend/data/dev-data.json` is tracked**, although `.gitignore` has its folder: it came in with the rename commit (`20aa89e`). It holds two made-up local players, nothing personal | `git rm --cached`, so the file stays on your computer                                                                                            |
| References to `legacy/` | 60 files in the four packages, plus the root files and the docs                                                                                                                        | `git grep -i legacy` finds only the plans and `decisions.md`                                                                                     |

#### 8.7 The commits

Each one passes `npm run check` on its own, and `npm run test:e2e` runs after each.

**Before the first:** the full e2e run with every comparison, and its result written here.

| #   | Commit                                                                                                                          | Risk                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Stop tracking the development data**                                                                                          | Low. A teammate who pulls it loses their local `dev-data.json` (or git asks them to move it first), so tell them. It holds only test data                                                                |
| 2   | **Name the text keys after the games**, with `legacy/` still there. The parity test maps the old names to the new               | Medium: many files, small edits. TypeScript finds a missed key, the parity test a changed text, and the comparisons a wrong text on the screen                                                           |
| 3   | **Make the tests stand without the old site**: `ready-units.ts`, the CSS and font guards, the map line test                     | Low. Only tests change                                                                                                                                                                                   |
| 4   | **Add `test:screens`** beside the comparisons, with the same scenarios                                                          | Low to medium: the scenarios move to a file both tests use, so the comparisons must still pass                                                                                                           |
| 5   | **Delete `legacy/`**, the comparisons, the parity tests, `pixelmatch` and the settings. The `old-site` tag must exist before it | Medium: large, but only deletions. The proof stops here, so every comparison runs right before it. The other danger is something that used the folder unnoticed, so it is checked after a clean `npm ci` |
| 6   | **Delete the unused texts and the placeholder page**, and add `texts.test.ts`                                                   | Low to medium: a key built in a way the search missed. TypeScript and `test:screens` would show it                                                                                                       |
| 7   | **Comments without the old site**, and the `localStorage` rule                                                                  | Low, but about 80 files to read. The only code in it is the ESLint rule                                                                                                                                  |
| 8   | **README and docs**                                                                                                             | Low. Every command and path in it is tried. Between commits 5 and 8 some links in the docs point to files that are gone, so the branch is merged whole                                                   |

**The last comparison with the old site (2026-12-16)**, on the code of commits 1 to 4, right before `legacy/` is deleted: the whole e2e suite, the 3D included, with 3 workers. **140 of 141 passed; 98 of the 99 comparisons.**

- The one that failed is `stage-2-garden (he)`, with 0.45% of the pixels different (the limit is 0.2%). The picture shows the same scene one animation frame apart: the bee, a creature and the lines in the lens are moved by about a pixel. Alone, it failed twice more with exactly the same number, and then passed. It had also passed earlier that day, on the renamed keys.
- The same happened before with `stage-2-night (en-XA)` (0.32%). **It is not from this phase:** the code from before the rename gave the same number in one of its three runs, and passed the other two.
- So every one of the 99 comparisons passed at least once on the code with the new keys, but not all of them in one run.

**Done so far:**

- **Commit 1** changes nothing but git's list of files, so Adi runs it.
- **Commit 2:** 377 uses of the keys in 40 files. With the new names turned back into the old ones, every file is the same as before, but for line breaks.
- **Commit 3:** each new guard was seen to fail on a file broken on purpose.
- **Commit 4:** the 98 screenshots were made, and a second run matched all of them. The first `--update-snapshots` has to be run on each computer.

- **Commit 5:** checked after a clean `npm ci`: `npm run check` passes, and all 42 e2e tests. `test:screens`: 97 of 98 match. `stage-2-boss (en-XA)` is one animation frame apart (2017 pixels), as `stage-2-garden` was above; alone, it passed twice and failed once with the same number.
- **Commit 6:** the 67 texts and the placeholder page. Each check of `texts.test.ts` was seen to fail on a file broken on purpose. `npm run check` and the 42 e2e tests pass; `test:screens`: 97 of 98 match, and `stage-2-night (en-XA)` is a frame apart (the difference was looked at: moved by a pixel, no text changed).
- **Commit 7:** 154 files, nearly all comments, and the rule against `localStorage` and `sessionStorage`, seen to fail on both. `npm run check` and the 42 e2e tests pass. `test:screens` after it, on the final code: **all 98 match**.
- **Commit 8:** the README and the docs. Every path and command in the README was checked to exist. In `CLAUDE.md` and `docs/todo.md` only the lines that pointed to something that is gone were changed.
- **In git, commit 6 came before commit 5**, so commit 6 alone does not pass `npm run check`: the parity test was still there. From commit 5 on it does.
- **The final checks (8.6):** no `window.claude` and no `any` in the code, no secrets found in the files, `dev-data.json` is not in git, and `legacy` is named only in the plans.
- **The `npm run check` failure of 148 tests had a cause**, and it is fixed: on Windows, in a terminal whose folder starts with `c:` and not `C:`, jest-dom got a second copy of Vitest, so its matchers were missing from the tests' `expect`. It failed every time there, and never with `C:`. `frontend/src/test/setup.ts` now adds the matchers itself.
- **The dashboard that measured 390.00001 pixels** is compared in whole pixels now.

**Failures that come and go** are in `docs/todo.md`. The one to know here: on Windows, Node sometimes crashes in the middle of the e2e run (0xC0000409, as in phase 7), in Vite's preview server or in a Playwright worker. Every test after that fails with `ECONNREFUSED`. With 3 workers (`npx playwright test --workers=3` in `e2e/`) it happened less.

#### 8.8 Decisions (all five approved as recommended, 2026-12-15)

1. **What replaces the comparisons?** This plan first said that their screenshots become the baseline of ordinary tests. **Recommended: run by hand, not in git** (8.2). The other way: about 15 screenshots in git, checked on GitHub. Better once the design has settled.
2. **Delete all 67 unused texts, or only the four `buddy.prompt.*`?** **Recommended: all.** They stay in git history for the AI plan, and the test for unused keys needs a clean start. With only the four, that test would carry a list of 63 exceptions. Shira should know about the 36 of the time machine.
3. **The player's ID stays in `localStorage` until login?** **Recommended: yes**, and the rule becomes "only the language and the player's ID".
4. **Change `CLAUDE.md`, `docs/todo.md` and one Hebrew description in the unit schema** (it names `SQU.upgrade`, which goes)? **Recommended: yes**, after you review the Hebrew. `CLAUDE.md` changes only where it describes the move and links to `legacy/`.
5. **The `old-site` tag: will you make and push it?** **Recommended: yes**, before commit 5 is pushed. Without it the old site is still in git history, only harder to find.

#### 8.9 Not in this phase

- The move from 5 games to 4, and any renaming of `s1`–`s5`, the stage numbers in addresses, or saved data.
- The safety words, the chat's behavior and its note. **Nothing in the code keeps the chat from children yet** (`docs/todo.md`), so merging this is not permission to put the app online.
- Any change to the look: no Tailwind, no merging of the `-extra.css` files into the copies, no CSS Modules.
- New versions of three.js, TypeScript or other packages.
- Supabase, login, hosting and AI. Each gets its own plan: **Supabase** (below), **login** (Supabase Auth, roles for students and teachers, RLS policies, the player ID linked to the user), and **hosting** (the frontend and backend on hosting services).
- Renaming the `stage-3/` folder of the photos: it is an address in the Supabase bucket.
- Rewriting git history to take `dev-data.json` out of it.

## How to run it (after phase 6)

```
npm install
npm run data:reset    # optional: start over with only the sample data
npm run dev           # client on http://localhost:5173, server on :3000
npm run check         # format, lint, types, all tests
npm run test:e2e      # the whole app in a browser (once before: npx playwright install chromium, in e2e/)
npm run build         # the client for production, in frontend/dist
```

## Not in this plan

- **AI (Claude).** Today create-unit (a draft unit), the dashboard (a lesson plan) and the buddy (QueenB's answers) ask Claude through `window.claude`, which exists only inside Claude artifacts. Outside them, each one already uses its sample text, and after this plan that is all they do. Bringing Claude back means a paid Claude API key on the server, `/api/ai/*` endpoints with a rate limit, and the prompts moved to the server. It gets its own plan, after login, so that only signed-in teachers can use what costs money.
- **Supabase.** The first plan after this one. One Supabase project, the team's `beesafe` (in the cloud, so no Docker), which already serves stage 1's photos from its public `phone-images` bucket. One project is enough at this size: there is no separate development database; SQL migrations in `supabase/migrations` made from the data model above, with Row Level Security on; Supabase implementations of the same repository interfaces, which must pass the same contract tests; then `DATA_STORE=supabase`. Services, controllers, routes and the frontend don't change.
- **Login** and **hosting**: after Supabase, above.

## Open questions (they don't block phase 1)

- The stage content stays in files for now. Should teachers be able to edit it later? Then it moves to the database with its own plan.
- The dashboard shows a sample class. Real class data needs login and a link between students and teachers; until then it stays a sample.
