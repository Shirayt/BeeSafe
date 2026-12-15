# BeeSafe

> The team's decisions are in [CLAUDE.md](CLAUDE.md) and [docs/decisions.md](docs/decisions.md).

A learning site about online safety, in Hebrew (right to left) and ready for other languages. Students play five stages with QueenB, and teachers get a demo dashboard.

The site is moving from plain HTML, CSS and JavaScript to a React frontend and a layered TypeScript backend. The steps and the decisions behind them are in [docs/fullstack-plan.md](docs/fullstack-plan.md). Until the move is done, the site that works is the one in `legacy/`.

## Run the current site

Open `legacy/index.html`, or serve the folder:

```
python -m http.server 8000 --directory legacy
```

Then go to http://localhost:8000. How the site is built, and how to change its content, is in [legacy/README.md](legacy/README.md).

## Repository

One repository with [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces). Each folder is a package with its own `package.json`:

| Folder          | Package             | What is in it                                                                     |
| --------------- | ------------------- | --------------------------------------------------------------------------------- |
| `frontend/`     | `@beesafe/frontend` | The site in React: the map and the closet are ported, the other pages come next   |
| `backend/`      | `@beesafe/backend`  | The API: routes → controllers → services → repositories (the repositories so far) |
| `shared/`       | `@beesafe/shared`   | Types and rules both sides use: the stages, the unit template and its checks      |
| `e2e/`          | `@beesafe/e2e`      | Playwright tests of the whole app: the client and the server together             |
| `legacy/`       | `@beesafe/legacy`   | The current site, with its tests. A page leaves it when its React version is done |
| `docs/`         |                     | The plans, and `unit-template.md` (written by `npm run generate`; do not edit it) |
| `eslint-rules/` |                     | The project's own ESLint rule (`no-hardcoded-text`), with its tests               |

The tools are installed once, at the root: TypeScript, ESLint (with typescript-eslint), Prettier and Vitest. A package lists only what it needs to run.

## Development

You need [Node.js](https://nodejs.org/) 24 (the version is in `.nvmrc`; 22.22 and later also work: 22.18 is the first 22 that runs TypeScript itself, and React Router needs 22.22). Install everything once, at the root:

```
npm ci
```

Then, at the root:

| Command                | What it does                                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`        | Formatting, lint, types and every test, in every package. Run it before every commit                                                                                                                |
| `npm test`             | Every package's tests                                                                                                                                                                               |
| `npm run test:e2e`     | The whole app in a browser (Playwright). Once before: `npx playwright install chromium` in `e2e/`                                                                                                   |
| `npm run test:screens` | Every page against a screenshot made earlier on this computer, for a change that must not be seen. Make them before the change with `npm run test:screens -- --update-snapshots`. Not run by GitHub |
| `npm run typecheck`    | Checks the TypeScript in `shared/`, `backend/`, `frontend/` and `e2e/`                                                                                                                              |
| `npm run lint:fix`     | Fixes the ESLint problems that can be fixed automatically                                                                                                                                           |
| `npm run format`       | Formats every file with Prettier                                                                                                                                                                    |
| `npm run generate`     | Writes the files made from the unit template: its docs and its TypeScript types                                                                                                                     |
| `npm run dev`          | Starts the server (http://127.0.0.1:3000/api) and the client (http://localhost:5173); each restarts or reloads on every change. `dev:backend` / `dev:frontend` start one                            |
| `npm run build`        | Builds the client for production, in `frontend/dist/`                                                                                                                                               |
| `npm run data:reset`   | Deletes the server's development data, leaving only the ready-made content                                                                                                                          |

To run one package's script, name the package: `npm test -w @beesafe/legacy`. To add a dependency to one package: `npm install <name> -w @beesafe/backend`; a tool for every package goes at the root with `npm install -D <name>`.

GitHub runs `npm run check` on every pull request and every push to `main` (`.github/workflows/check.yml`), and Dependabot proposes dependency updates once a week (`.github/dependabot.yml`).

In VS Code, install the recommended extensions when it asks (`.vscode/extensions.json`). Files are then formatted on save, ESLint problems are shown as you type, and the editor uses the project's TypeScript: accept "Use workspace version" if it asks.

### TypeScript

- `tsconfig.base.json` has the settings every package shares, all strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). Each package's `tsconfig.json` extends it and adds only its environment: `backend/` gets Node's types, `frontend/` the browser's, and `shared/` neither, so code there runs on both sides.
- `tsc` only checks types; it writes no files. Vite builds the client, and Node runs the server's TypeScript itself.
- `frontend/` has two TypeScript projects, as in Vite's own template: `tsconfig.app.json` (the browser code) and `tsconfig.node.json` (`vite.config.ts` and the tests that read files); its `tsconfig.json` only points at them.
- `shared/` has no build step: it exports its TypeScript source, and the client and the server compile it with their own code.
- In `shared/`, the tests (`test/`) and the scripts (`scripts/`) have their own `tsconfig.json` with Node's types, so only `src/` must run in a browser too.

### The unit template

The template is a JSON Schema in `shared/src/unit/schema.ts`. Everything else comes from it: the checks (`problems()`, with [Ajv](https://ajv.js.org/)), the limits the games use (`LIMITS`), the `Unit` type (`unit.generated.ts`) and `docs/unit-template.md`. After changing it, run `npm run generate`; a test fails when a generated file is out of date. Problems have a code and params and no text, so each side shows them in its own language.

Until the old site is gone, it has its own copy of the template (`legacy/js/shared/unit-template.js`). `shared/test/legacy-parity.test.ts` checks that both give the same schema, problems, upgrades and limits, so a change goes into both.

- TypeScript is 6.0 on purpose: 7.0 is the new native compiler, and typescript-eslint does not support it yet. Move to it when typescript-eslint does.

### The server's data

The services will read and save through the repositories in `backend/src/repositories/`: one interface per resource (`units.repository.ts` and the rest). The services know only these interfaces, so the storage can change without changing them. For now the repositories in `local/` implement them on a store in memory (the tests) or in a JSON file, `backend/data/dev-data.json` (development, git-ignored). Supabase comes after this plan, with its own repositories.

- Every implementation must pass the contract tests in `backend/test/repositories/contracts/`, so they all behave the same.
- The ready-made units and the sample feed posts are in `backend/content/he/` (JSON), checked when they are read. Until the old site is gone they are also in `legacy/js/content/`, and `backend/test/legacy-content.test.ts` checks that both are the same, so a change goes into both.
- A data file that cannot be read stops the server with what is wrong, so nothing is lost; `npm run data:reset` deletes it.

### The server

`npm run dev` starts it; `GET /api/health` answers when it is up. Its settings come from the environment, and from `backend/.env` when there is one: copy `backend/.env.example`, which lists them all. Every setting has a default for running on this computer, and a wrong one stops the server with what is wrong.

- `src/app.ts` builds the Express app: security headers (helmet), CORS for the client only, JSON bodies up to 100 kB, a request log line with a request ID (also sent back in `X-Request-Id`), the routes, then `notFound` and `errorHandler`.
- Every error response has the same shape: `{ "error": { "code": "unit_not_found", "message": "…" } }`. Throw an `AppError` (or `NotFoundError`, `ValidationError`) for an error the API answers on purpose; anything else is a 500 that is logged and hides its message.
- A controller checks its request with `parseRequest(req, { params, query, body })` (zod schemas) and reads the player with `playerIdOf(res)` after the `playerId` middleware.
- `src/container.ts` is the one place that builds the implementations: the repositories that `DATA_STORE` names, then the services and the controllers.

The API is under `/api` and needs an `X-Player-Id` header (a UUID the client makes once) on every route but `/health`. The table of endpoints is in [docs/fullstack-plan.md](docs/fullstack-plan.md#api), and the request and response types in `shared/src/api/`. Each request goes through the layers in one direction:

- `routes/` connect a method and a path to a controller handler, after the `playerId` middleware.
- `controllers/` check the request (`parseRequest`), call one service and send the response. No rules.
- `services/` hold the rules: which units a player sees, the streak, best XP, who can publish. They throw `AppError`s and use only the repository interfaces.
- `repositories/` read and save, and nothing else.

Tests: `test/services/` for the rules, `test/routes/` for the HTTP side (Supertest), both on a memory store.

### The client

`npm run dev` starts it with the server; it opens at http://localhost:5173 and sends `/api` to the server. It is React 19 with Vite, React Router (data mode) and TanStack Query. The map (`/`) and QueenB's closet (`/closet`) are ported. Until each other page is ported (phase 7 of the plan), its route shows a placeholder, and the old site in `legacy/` is the one to use for it.

- `src/app/routes.tsx` has every route. Each page is loaded the first time it is opened, so each is its own bundle. A route that needs data loads it in its loader through the `QueryClient`, so the page finds it in the cache.
- `src/api/http.ts` is the only way to call the API: it sends the player's ID (`api/player-id.ts`) and throws an `ApiError` with the API's error `code` for every failure. Each resource has a file with its calls, its queries (`unitQuery(id)`) and its mutations (`useSaveScore()`); the query keys are all in `api/query-keys.ts`.
- Texts come from `t('key')` (react-i18next), with typed keys: a key that is not in `src/i18n/locales/he.json` is a type error. ESLint (`beesafe/no-hardcoded-text`) fails on Hebrew written in the code or the JSX. The stage content is in `src/content/he/`. `?lang=en-XA` shows the test language.
- **The games are named after what they are, not their place in the unit**: `src/pages/stage/time-machine/TimeMachinePage.tsx`, its content in `src/content/he/time-machine.ts` (section `timeMachine`), its Playwright test in `e2e/tests/time-machine.spec.ts`. `pages/stage/stage-pages.ts` says which page plays each stage. The numbers stay where they are an address or saved data: the URL (`/units/:id/stages/3`), a unit's `s1`–`s5`, the saved progress, and the text keys (`stage3.*`) until the old site is gone.
- **QueenB's chat bee** (`src/queenb/buddy/`) is on the map, in the closet and in every stage, loaded after the page in a bundle of its own. A page says where it is (`useBuddyPlace`, or `StageRoute` for a stage) and what happened in it (`useBuddyReport`); the bee never watches the page. She answers with ready-made lines (`content/he/queenb.ts`) and has no AI. The chat is safe by design: a message goes through the safety check first (`answers.ts`; its words are in the content files, the unreviewed ones in `safety-words-unreviewed.ts`), nothing is sent to the API or saved, and the chat of a visit is in memory only. The chat must not go to children before the safety words are approved (`docs/todo.md`).
- **Each page brings its own CSS**: `usePageStyles(sheets)` puts its stylesheets in `<head>` while it is shown and takes them out when it goes, as each HTML page of the old site had only its own. The old CSS clashes between pages, so it must not be imported globally. The shared sheets and the usual sets are in `src/styles/sheets.ts`.
- Until the old site is gone, the texts, the stage texts, the fonts, the images and the shared CSS are in both; `frontend/test/legacy-parity.test.ts` checks that they are the same, so a change goes into both.

Tests: `*.test.tsx` next to the code, with Testing Library in jsdom, and MSW for the API (`src/test/server.ts`: each test answers the requests it expects; `src/test/student-api.ts` is a small fake of the player's API for the student pages). `e2e/` runs the whole app in Chromium with Playwright: the server on a memory store and the client, on ports of their own. It also serves `legacy/`, and compares each ported page's screenshot with the old page's, in Hebrew and in the test language (`e2e/tests/legacy-compare.spec.ts`); a difference saves both screenshots and the difference in `e2e/test-results/`. The educator feed is shared by every player, so the tests that change it (thanks, saves, publishing) are tagged `@feed-reacts` and `@feed-publishes` and run after the rest, in projects of their own (`e2e/playwright.config.ts`).
