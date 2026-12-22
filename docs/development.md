# Development guide

How the code is built and how to add to it. What BeeSafe is, and how to run it, is in the [README](../README.md). The team's decisions are in [CLAUDE.md](../CLAUDE.md) and [decisions.md](decisions.md).

It is a React app (`frontend/`) and an Express API (`backend/`), both in TypeScript, with the types and rules they share in `shared/`. The API, the saved data and what comes next are in [architecture.md](architecture.md). The earlier site, in plain HTML and JavaScript, is at the git tag `old-site`.

**Not for children yet:** QueenB's chat must not go to children before its safety words are approved, and nothing in the code hides it ([todo.md](todo.md)).

## Start

You need [Node.js](https://nodejs.org/) 24 (the version is in `.nvmrc`; 22.22 and later also work). At the root:

```sh
npm ci
npm run dev
```

The site opens at <http://localhost:5173>, and the API at <http://127.0.0.1:3000/api>. Your progress is kept in `backend/data/dev-data.json`, which is not in git; `npm run data:reset` deletes it.

## Repository

One repository with [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces). Each folder is a package with its own `package.json`:

| Folder          | Package             | What is in it                                                                |
| --------------- | ------------------- | ---------------------------------------------------------------------------- |
| `frontend/`     | `@beesafe/frontend` | The site in React: the map, the closet, the four games and the teacher pages |
| `backend/`      | `@beesafe/backend`  | The API: routes → controllers → services → repositories                      |
| `shared/`       | `@beesafe/shared`   | Types and rules both sides use: the stages, the unit template and its checks |
| `e2e/`          | `@beesafe/e2e`      | Playwright tests of the whole app: the client and the server together        |
| `docs/`         |                     | The current unit authoring contract and example documents                    |
| `eslint-rules/` |                     | The project's own ESLint rule (`no-hardcoded-text`), with its tests          |

The tools are installed once, at the root: TypeScript, ESLint (with typescript-eslint), Prettier and Vitest. A package lists only what it needs to run.

## Development

At the root:

| Command                    | What it does                                                                                                                                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`            | Formatting, lint, types and every test, in every package. Run it before every commit                                                                                                                                    |
| `npm test`                 | Every package's tests                                                                                                                                                                                                   |
| `npm run test:e2e`         | The whole app in a browser (Playwright). Once before: `npx playwright install chromium` in `e2e/`. On a busy computer add `-- --workers=3`                                                                              |
| `npm run test:screens`     | Every page against a screenshot made earlier on this computer, for a change that must not be seen. Make them before the change with `npm run test:screens -- --update-snapshots`. Not run by GitHub                     |
| `npm run typecheck`        | Checks the TypeScript in `shared/`, `backend/`, `frontend/` and `e2e/`                                                                                                                                                  |
| `npm run lint:fix`         | Fixes the ESLint problems that can be fixed automatically                                                                                                                                                               |
| `npm run format`           | Formats every file with Prettier                                                                                                                                                                                        |
| `npm run dev`              | Starts the server (<http://127.0.0.1:3000/api>) and the client (<http://localhost:5173>); each restarts or reloads on every change. `dev:backend` / `dev:frontend` start one                                            |
| `npm run build`            | Builds the client for production, in `frontend/dist/`                                                                                                                                                                   |
| `npm run data:reset`       | Deletes the server's development data, leaving only the ready-made content                                                                                                                                              |
| `npm run auth:check`       | Checks login against the real Supabase project, with an account it makes and deletes                                                                                                                                    |
| `npm run db:seed:demo`     | Makes the demo accounts and their class in Supabase ([architecture.md](architecture.md#login))                                                                                                                          |
| `npm run db:seed:showcase` | Prints the presentation data (a school with two made-up classes and their progress, and the QueenB group); with `-- --apply` writes it to Supabase. The real names are in `backend/data/showcase-team.json`, not in git |

To run one package's script, name the package: `npm test -w @beesafe/backend`. To add a dependency to one package: `npm install <name> -w @beesafe/backend`; a tool for every package goes at the root with `npm install -D <name>`.

GitHub runs `npm run check` on every pull request and every push to `main` (`.github/workflows/check.yml`), and Dependabot proposes dependency updates once a week (`.github/dependabot.yml`).

In VS Code, install the recommended extensions when it asks (`.vscode/extensions.json`). Files are then formatted on save, ESLint problems are shown as you type, and the editor uses the project's TypeScript: accept "Use workspace version" if it asks.

### TypeScript

- `tsconfig.base.json` has the settings every package shares, all strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). Each package's `tsconfig.json` extends it and adds only its environment: `backend/` gets Node's types, `frontend/` the browser's, and `shared/` neither, so code there runs on both sides.
- `tsc` only checks types; it writes no files. Vite builds the client, and Node runs the server's TypeScript itself.
- `frontend/` has two TypeScript projects, as in Vite's own template: `tsconfig.app.json` (the browser code) and `tsconfig.node.json` (`vite.config.ts` and the tests that read files); its `tsconfig.json` only points at them.
- `shared/` has no build step: it exports its TypeScript source, and the client and the server compile it with their own code.
- In `shared/`, the tests (`test/`) have their own `tsconfig.json` with Node's types, so only `src/` must run in a browser too.
- TypeScript is 6.0 on purpose: 7.0 is the new native compiler, and typescript-eslint does not support it yet. Move to it when typescript-eslint does.

### The server's data

**Switching branches with `DATA_STORE=file`** — Use a separate `DATA_FILE` per branch when working with different storage formats. The first successful write persists the local store in format 4.

The services read and save through the repository interfaces in `backend/src/repositories/`. The repositories in `local/` use memory for tests or a JSON file at `backend/data/dev-data.json` for development. The repositories in `postgres/` use Supabase (`DATA_STORE=supabase`). Their tests use PGlite and the same migrations.

- Every implementation must pass the contract tests in `backend/test/repositories/contracts/`, so they all behave the same.
- The local server reads and validates the catalog files under `backend/content/`. PostgreSQL startup reads and validates approved documents without writing to the database. Production checks the database against the original unit IDs and translated unit and language pairs discovered in the bundled catalog.
- A data file that cannot be read stops the server with what is wrong, so nothing is lost; `npm run data:reset` deletes it.

### The server

`npm run dev:backend` starts only the server; `GET /api/health` answers when it is up. Its settings come from the environment, and from `backend/.env` when there is one: copy `backend/.env.example`, which lists them all. Every setting has a default for running on this computer, and a wrong one stops the server with what is wrong.

- `src/app.ts` builds the Express app: security headers (helmet), CORS for the client only, JSON bodies up to 100 kB, a request log line with a request ID (also sent back in `X-Request-Id`), the routes, then `notFound` and `errorHandler`.
- Every error response has the same shape: `{ "error": { "code": "unit_not_found", "message": "…" } }`. Throw an `AppError` (or `NotFoundError`, `ValidationError`) for an error the API answers on purpose; anything else is a 500 that is logged and hides its message.
- A controller checks its request with `parseRequest(req, { params, query, body })` (zod schemas) and reads the player with `playerIdOf(res)` after the `playerId` middleware.
- `src/container.ts` is the one place that builds the implementations: the repositories that `DATA_STORE` names, then the services and the controllers.

The API is under `/api`. Every route but `/health` and logging in needs the session cookie that [login](architecture.md#login) sets. The table of endpoints is in [architecture.md](architecture.md#api), and the request and response types in `shared/src/api/`. Each request goes through the layers in one direction:

- `routes/` connect a method and a path to a controller handler, after the `playerId` middleware.
- `controllers/` check the request (`parseRequest`), call one service and send the response. No rules.
- `services/` hold the rules: which units a player sees, the streak, best XP, who can publish. They throw `AppError`s and use only the repository interfaces.
- `repositories/` read and save, and nothing else.

Tests: `test/services/` for the rules, `test/routes/` for the HTTP side (Supertest), both on a memory store.

### Testing QueenB's chat locally

`npm run dev:chat` starts the local login server with the chat on, answering with the fake provider (no AI service and no key), and the client in Vite's `chat` mode, which sends her unanswered questions to it. Log in as the demo student, `000000002` with the password `beesafe-local`. Under the chat, a panel for developers (`dev · …`) says how the last reply was made: her own safety reply, a ready-made answer or her fallback line, or the server's safety reply, its direct answer (`server direct`: where the player is, how the stage is played, its goal or the progress, from the game context with no AI call, `backend/src/queenb/answers/`) or the fake provider's, with the intent, the context and the estimated tokens the server sent. Only that server adds it, and only `npm run dev` shows it; a built app never does. Test with made-up messages only. The chat stays off everywhere else: `QUEENB_CHAT_ENABLED` is false by default, and the client sends nothing without `VITE_QUEENB_CHAT=on`.

**With OpenAI.** The team's paid provider (`backend/src/queenb/openai-chat-provider.ts`, the Responses API). Put `QUEENB_CHAT_PROVIDER=openai` and `OPENAI_API_KEY=…` in `backend/.env`, and run `npm run dev:chat`. That command reads only the `QUEENB_`, `OPENAI_` and `GEMINI_` chat settings from the file, never `DATA_STORE` or anything else in it, and the server logs `chatProvider: "openai"` with the model, never the key. The model is `gpt-6-luna` by default (`OPENAI_MODEL`), OpenAI's cheapest current small model; `gpt-5.4-mini` costs more and may write better Hebrew and Arabic. `OPENAI_REASONING_EFFORT` is `none` by default (no reasoning tokens); a model that does not take `none` answers `bad_request`, so use `low` with it. Every call is sent with `store: false`, so OpenAI keeps no response, and each call costs money: set a monthly budget limit on the key's project, and test with made-up messages only. Everything around the provider stays as it is: the safety check, the direct answers, the limits, the token budget and the check of her reply. The panel's `actual` row shows the tokens OpenAI counted: input (with the cached part, which costs less), output, reasoning and total. When OpenAI gives no reply, the panel says why, such as `chat_unavailable (OpenAIError:rate_limit)`: `rate_limit` (too many requests a minute; the server refuses at once, without a call, for the Retry-After OpenAI gave, or 20 seconds), `quota` (no credit left; refused for 10 minutes), `auth` (the key), `bad_request` (the model's name or a setting it does not take), `blocked` (a refusal or OpenAI's filter), `max_tokens`, `failed`, `unavailable` (tried once more), `network`, `invalid_response`, or `TimeoutError` after 15 seconds. For production activation, use the Render settings in [deploy.md](deploy.md#enabling-queenb-ai-chat).

**With Gemini.** To test her replies with a real AI, put `QUEENB_CHAT_PROVIDER=gemini` and `GEMINI_API_KEY=…` (a free key from Google AI Studio) in `backend/.env`, and run `npm run dev:chat`. That command reads only these settings, `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL` and `QUEENB_CHAT_CONTEXT` from the file, never `DATA_STORE` or anything else in it, and the server logs `chatProvider: "gemini"` with the model, never the key. The model is `gemini-3.5-flash-lite` by default, a model of the free tier; do not turn on billing for the key's project. On the free tier Google may use what it is sent to improve its products, so test with made-up messages only. Everything around the provider stays as it is: the safety check, the direct answers, the limits, the token budget and the check of her reply. The panel then shows two counts: `estimated`, the server's own count of the context, history and message it chose to send, and `actual`, the tokens Gemini counted for the call, which also include her system instructions. When Gemini gives no reply, the panel says why, such as `chat_unavailable (GeminiError:quota)`: `quota` (the free tier's limit; the server then refuses at once, without a call, until the delay Google gave has passed, or a minute), `auth` (the key), `blocked` (Google's safety filter), `max_tokens`, `unavailable`, `network`, `invalid_response`, or `TimeoutError` after 15 seconds. Production refuses `QUEENB_CHAT_PROVIDER=gemini`.

**How a message is answered.** After the safety check and the direct answers, the server sends the AI the same concise game context for every message, and the model decides whether it is relevant (`QUEENB_CHAT_CONTEXT=whole`, the default; `backend/src/queenb/optimizer/whole-context.ts`): where the student is, the stage, its goal, how it is played, what the stage shows, the first two hints, the unit and the progress, with the whole conversation the client sent. It never holds a stage's answer: the game context has none. Each stage also gets `GAME` lines (`backend/src/queenb/context/games/game-facts.ts`): how its game really works, written from the game's pages in `frontend/src/pages/stage/`. They say what the story is (for example, the phone in stage 1 belongs to a character in the story, not to the student), what each app or screen is for, what the student can do and what it costs, and why. They quote the names the student sees, in Hebrew or Arabic; a test checks those names against the client's content, and that none of the game's answers (links, explanations, red flags, actions, the lock code) is in them. On the map, `GAME 1` to `GAME 4` say in one line what each stage is. The classified strategy does not send them: they would take most of its budget. Her instructions (`safety/instructions.ts`) tell her to first understand what the student wants (help with the stage, progress, a general question about online safety, what a word means, something that may be happening to them, or none of these) and to use the game context only when the question is about the game. They also follow the language and the address form the student chose, read from the account on the server; without one, no gendered singular. The context is cut only past a ceiling of 1,400 estimated tokens: the oldest turns and the texts the stage shows go first, the place never. `QUEENB_CHAT_CONTEXT=classified` brings back the earlier way, for comparison: a keyword classification finds the reply's mode (`optimizer/reply-mode.ts`), and the mode chooses both what is sent (600 estimated tokens, 1,000 for a follow-up or a concern) and her instructions. The panel shows which way was used, the mode for the classified one, the address form, and the estimate with her instructions, so it can be set against Gemini's own count. In a comparison on 28 new synthetic questions (Hebrew and Arabic), the whole context used about 1,340 input tokens per call as Gemini counted them, against about 900, with the same output. It answered as well or better, and was not misled when the keywords misread a question. `GEMINI_THINKING_LEVEL` (`MINIMAL` by default, or `LOW`, `MEDIUM`) lets the model think more before it replies; its thinking tokens count as output. In a test of 20 questions about the games, `LOW` wrote no better than `MINIMAL`, and 4 of its 20 calls ended with `max_tokens` before any reply, so keep `MINIMAL`.

### The client

It is React 19 with Vite, React Router (data mode) and TanStack Query, and sends `/api` to the server.

- `src/app/routes.tsx` has every route. Each page is loaded the first time it is opened, so each is its own bundle. A route that needs data loads it in its loader through the `QueryClient`, so the page finds it in the cache.
- `src/api/http.ts` is the only way to call the API: it sends the session cookie (same origin only) and throws an `ApiError` with the API's error `code` for every failure. Each resource has a file with its calls, its queries (`unitQuery(id)`) and its mutations (`useSaveScore()`); the query keys are all in `api/query-keys.ts`.
- Texts come from `t('key')` (react-i18next), with typed keys: a key that is not in `src/i18n/locales/he.json` is a type error. ESLint (`beesafe/no-hardcoded-text`) fails on Hebrew written in the code or the JSX. The stage content is in `src/content/he/`. `?lang=en-XA` shows the test language.
- **The games are named after what they are, not their place in the unit**: `src/pages/stage/time-machine/TimeMachinePage.tsx`, its content in `src/content/he/time-machine.ts` (section `timeMachine`), its interface texts (`timeMachine.*` in `he.json`), its Playwright test in `e2e/tests/time-machine.spec.ts`. `pages/stage/stage-pages.ts` says which page plays each stage. The numbers stay where they are an address or saved data: the URL (`/units/:id/stages/3`), a unit's `s1`–`s4`, and the saved progress. The certificate is not a stage: it is a page of its own (`/units/:id/certificate`, `src/pages/certificate/`), opened when every stage of the unit has a score (`src/lib/finished-units.ts`).
- **QueenB's chat bee** (`src/queenb/buddy/`) is on the map, in the closet and in every stage, loaded after the page in a bundle of its own. A page says where it is (`useBuddyPlace`, or `StageRoute` for a stage) and what happened in it (`useBuddyReport`); the bee never watches the page. She answers with ready-made lines (`content/he/queenb.ts`). The chat is safe by design: a message goes through the safety check first (`answers.ts`; its words are in the content files, the unreviewed ones in `safety-words-unreviewed.ts`), then her ready-made answers; only a question none of them answers is sent to `POST /api/queenb/chat` (`server-chat.ts`), and only when the client's chat is on (`VITE_QUEENB_CHAT=on` at build, or `npm run dev:chat`). Off, nothing is sent. Nothing is saved, and the chat of a visit is in memory only. The chat must not go to children before the safety words are approved (`docs/todo.md`).
- **Each page brings its own CSS**: `usePageStyles(sheets)` puts its stylesheets in `<head>` while it is shown and takes them out when it goes. The CSS is written per page and clashes between pages, so it must not be imported globally. The shared sheets and the usual sets are in `src/styles/sheets.ts`.
- **Tailwind** is for the regular screens (map, closet, sign-in, the teacher's class pages); a game keeps its own CSS. Every class starts with `tw:` (`tw:bg-pink tw:ps-4 tw:md:flex`), since the page sheets already use names such as `.grid` and `.ring`. The colors and fonts are the site's variables (`tw:bg-card`, `tw:text-soft`, `tw:font-heading`), and Tailwind's own palette is off. It loads once, in `main.tsx`, from `src/styles/tailwind.css`, in a layer, so a page sheet wins over it: on a screen built with Tailwind, leave the page sheet out of what it styles.
- **Nothing is saved in the browser** but the language, the player's ID, which stays there until there is login, and a teacher's language and last class (`lib/teacher-preferences.ts`). ESLint fails on `localStorage` and `sessionStorage` anywhere else; progress goes through the API.

Tests: `*.test.tsx` next to the code, with Testing Library in jsdom, and MSW for the API (`src/test/server.ts`: each test answers the requests it expects; `src/test/student-api.ts` is a small fake of the player's API for the student pages). `e2e/` runs the whole app in Chromium with Playwright: the server on a memory store and the client, on ports of their own. `npm run test:screens` (`e2e/screens/`) compares every page with a screenshot made earlier on the same computer, in Hebrew and in the test language; a difference is saved in `e2e/test-results/`. In the 3D of The Bee Kingdom one of them sometimes comes out a frame apart and fails, with the same picture moved by a pixel: look at the difference before you search for a bug.

## How a request travels

Finishing a game saves its XP:

1. The page calls `useSaveScore()` (`frontend/src/api/progress.ts`), which sends `PUT /api/me/scores/:unitId/:stage` through `http.ts`.
2. `backend/src/routes/me.routes.ts` gives it to `MeController`, which checks it with the zod schemas of `schemas/requests.ts`.
3. `ProgressService` holds the rule, that only the best XP counts, and saves through `ScoresRepository`.
4. The answer has the shape of a type in `shared/src/api/progress.ts`, the same one the client reads. The client then fetches the scores again, so the map shows the new XP.

## Adding to the app

Run `npm run check` after each, and `npm run test:e2e` after a change that a user can see.

### Adding a page

The closet (`frontend/src/pages/closet/`) is a full example.

1. Make `src/pages/<name>/<Name>Page.tsx`. Name its stylesheets in a constant, `const SHEETS = [...STUDENT_PAGE, closet]` (the CSS imported with `?inline`; `TEACHER_PAGE` for a teacher page), and call `usePageStyles(SHEETS)`. Colors and fonts come from the variables of `src/styles/theme.css`.
2. Add a route in `src/app/routes.tsx` with `lazy`, so the page is a bundle of its own. If it needs data, load it in the `loader` and read it in the page with `useSuspenseQuery`.
3. Put its texts in `src/i18n/locales/he.json`, in a section named after the page (see Texts and languages).
4. On a student page, call `useBuddyPlace` so QueenB's chat bee knows where she is.
5. Add a test next to it (`<Name>Page.test.tsx`), and one in `e2e/tests/` for what a user does there.

### Adding an endpoint

`GET /api/units/:unitId` is a full example.

1. The request and response types go in `shared/src/api/`, so the client and the server use the same ones.
2. The zod schema of what it takes goes in `backend/src/schemas/requests.ts`, with `satisfies z.ZodType<…>` of the type.
3. The rule goes in a service such as the [unit catalog](../backend/src/services/units-v5-catalog.service.ts). Use `AppError` for expected API errors and define new error codes in `shared/src/api/errors.ts`.
4. The [unit controller](../backend/src/controllers/units-v5.controller.ts) checks the request with `parseRequest`, calls the service and sends the response.
5. The route goes in `routes/units.routes.ts`. A new resource needs a router of its own in `app.ts`, and its service and controller in `container.ts`.
6. Tests: the rule in `test/services/`, the HTTP side in `test/routes/`.
7. In the client, the call and its query or mutation go in `frontend/src/api/`, with the key in `query-keys.ts`.

### Adding a repository

`stage-state.repository.ts` is a small full example.

1. The record's type goes in `shared/src/model/`, and the interface in `backend/src/repositories/<name>.repository.ts`. Add it to `Repositories` in `repositories.ts`, whose header has the rules every implementation keeps.
2. Write contract tests in `backend/test/repositories/contracts/`, and run them from `local-repositories.test.ts`. Every later implementation must pass the same ones.
3. Write the local implementation in `backend/src/repositories/local/` and define any new stored data in `local-data.ts`. Register shared repositories in [create-local-shared-repositories.ts](../backend/src/repositories/local/create-local-shared-repositories.ts). The container constructs the v5 unit repository separately.
4. Give it to the services that need it in `container.ts`.

### Adding a game

Every unit has the same stages, listed once in `STAGES` (`shared/src/stages.ts`): `key` is where the stage's content sits in a unit (`s1`), and `gameId` is which game it is. TypeScript marks most of the places a new stage is missing from.

1. Add the stage to `STAGES`, and its name, game and goal to `frontend/src/content/he/stages.ts`.
2. Define the stage data in the unit types (`shared/src/unit/unit-v5.ts`) and update the validator (`shared/src/unit/validate-v5.ts`). Adding a required stage changes the unit format and requires an explicit migration of existing documents and progress before deployment.
3. Make its page in `frontend/src/pages/stage/<game>/`. It gets `unit` and `stage` (`StagePageProps`), shows `<StageHeader>`, and saves with `useStageProgress`. What the games share (QueenB's lines, the items a score opens, the levels) is in `pages/stage/kit/`. Keep the rules of the game in a file without React, as `kingdom-game.ts`, so they can be tested alone.
4. Connect the page: its name and its stage in `pages/stage/stage-pages.ts`, and its import in `StageRoute.tsx`.
5. Add its content file in `src/content/he/`, with its type in `content/types.ts` and its section in `content/content.ts`.
6. Add the stage's color to [game-texts.ts](../frontend/src/pages/teacher/create-unit/game-texts.ts). The teacher reviews each stage through [DraftReviewV5.tsx](../frontend/src/pages/teacher/create-unit/DraftReviewV5.tsx), which reads the stages from `STAGES` and their fields from the draft.
7. Add QueenB's lines for the stage to `src/content/he/queenb.ts`: `mapLines`, `stageOpenings` and `hints`.

**When the number or the order of the stages changes:**

- Progress is saved by stage number, and so are some texts (`stageOpenings`, `hints`). Reordering needs all of them changed, and the saved progress converted.
- Some texts say "five stages" in words. Search `he.json` and `content/he/` for `חמש`, `חמישה` and `חמשת`.
- A unit with fewer stages, or with games of its own choice, needs a new version of the template in which the unit lists its stages, and pages that read that list instead of `STAGES`.

## The content

Change only the text between the quotes; no game code has to be touched. Names such as `key`, `clue` and `id` connect items to each other, and some are in saved data, so keep them.

| What                                                                   | Where                                                      |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| The ready-made units, and the sample posts of the feed API             | `backend/content/he/v5-units/*.json` and `feed-posts.json` |
| The texts of each game: its shared interface, opening and end          | `frontend/src/content/he/`, a file named after the game    |
| Everything QueenB says: greetings, hints, chat answers, safety replies | `frontend/src/content/he/queenb.ts`                        |
| The topics for a new unit                                              | `frontend/src/content/he/create-unit.ts`                   |
| Buttons, labels and messages                                           | `frontend/src/i18n/locales/he.json`                        |

## The unit template

Every unit is one version 5 JSON document, with stages in `s1` through `s4`. Saves with an older template version fail validation, and stored documents that fail validation are omitted. See the [unit authoring contract](unit-authoring-contract.md) for IDs and localization. The PostgreSQL rehearsal checks that saved v5 boards still open.

## Texts and languages

The site is in Hebrew and ready for other languages. Interface texts are in `src/i18n/locales/<lang>.json` and read with `t('map.title')`. Learning content is in `src/content/<lang>/` and read with `useContent('swarm')`. A unit is content too, and its `lang` says in which language.

- **Whole sentences with values**, never glued from pieces, because word order changes: `t('stage.of', { n, total })`.
- **Plurals** by `count`, a key per form: `days_one`, `days_two`, `days_other`.
- **Tags:** a text is plain. One with a bold word has a key that ends in `Html` and is shown with `<Trans>`; only `b`, `strong`, `i`, `em`, `small` and `br` are allowed.
- **Keys** are written whole, or with one part from a typed value (``t(`dashboard.status.${status}`)``), so TypeScript and `frontend/test/texts.test.ts` can check them. That test fails on a text nothing uses.
- **Dates, numbers and lists** go through `useFormat()`, sorting through `Intl.Collator`, and arrows that point along the line through `useArrows()`.
- **Direction:** CSS uses logical properties (`margin-inline-start`, `text-align: start`). A rule that is fixed to one side says so with `/* כיוון קבוע */` on its line, and `frontend/test/css-direction.test.ts` fails on one that does not. The same goes for Tailwind: `tw:ms-4`, `tw:pe-2`, `tw:start-0`, `tw:text-start`, never `tw:ml-4` or `tw:text-left` (`frontend/test/tailwind-direction.test.ts`). A movement or a shadow that follows the reading direction is multiplied by `--to-end`, and an icon that points forward has the class `icon-forward`.
- **A part in another language than the page** gets its own `lang` and `dir`: `{...useLangAttributes(unit.lang)}`.

**The test language:** add `?lang=en-XA` to an address, and every text becomes longer Latin letters in brackets, left to right. Hebrew that stays is written in the code, and a text that is cut off would be cut in a longer language too. `?lang=he` goes back.

**Adding a language:** its texts go in `locales/<lang>.json`, and the file goes in `LOCALES` in `i18n.ts`. While it has only some of them, it is in `PARTIAL_LANGS` (`src/i18n/languages.ts`) and offered only on the login page; today Arabic and English are, with the login texts. When all of its texts are there, move it to `SUPPORTED_LANGS`, add its content sections to `CONTENT` in `content/content.ts`, and the whole site has it. The plural forms are those of the language. A text or a section that is missing stays in Hebrew. `frontend/test/texts.test.ts` checks that every text of a language is a Hebrew text with the same `{{values}}`, and that a language in `SUPPORTED_LANGS` has all of them.
