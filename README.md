# BeeSafe - Online Safety Learning for Kids

![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6)
![React](https://img.shields.io/badge/React-19-61DAFB)
![Node](https://img.shields.io/badge/node-24-339933)
![Express](https://img.shields.io/badge/Express-5-black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8)
![Three.js](https://img.shields.io/badge/Three.js-0.187-black)
![PixiJS](https://img.shields.io/badge/PixiJS-8-E72264)
![Tests](https://img.shields.io/badge/unit%20tests-835%20passing-brightgreen)
![E2E](https://img.shields.io/badge/e2e-Playwright-45BA4B)
![Status](https://img.shields.io/badge/status-hackathon%20prototype-orange)

> The team's decisions are in [CLAUDE.md](CLAUDE.md) and [docs/decisions.md](docs/decisions.md).

## 🎯 Overview

BeeSafe is a Duolingo-style learning app about online safety for children, built for the QueenB BeSafe hackathon (23/12/2026). The site is in Hebrew (right to left) and built to support more languages.

- **Students** follow a map of units, play four games in each, collect XP and a daily streak, dress their bee in the closet, and get a certificate with their name when a unit is done
- **Teachers** get a demo dashboard, an educator feed to share units (thanks and saves), and a flow to create a unit
- **QueenB** is a chat bee on the map, in the closet and in every game. She gives ready-made hints and answers questions, and has **no AI today**. Every message goes through a safety check first, nothing is sent to the API or saved, and the chat of a visit is in memory only
- **Units** are JSON, checked against one versioned JSON Schema (the unit template), so any topic plays in all four games

> **⚠️ Not for children yet:** QueenB's chat must not go to children before its safety words are approved, and nothing in the code hides it. See [docs/todo.md](docs/todo.md).

## 🚀 Quick Start

You need [Node.js](https://nodejs.org/) 24 (the version is in `.nvmrc`; 22.22 and later also work).

```bash
npm ci          # install, from the repository root
npm run dev:login # start the client and local login
```

The site opens at `http://localhost:5173`. See [local login](#local-login-without-supabase) for fictional student and teacher accounts.

## 📐 Architecture

```text
┌──────────────────────────┐     ┌──────────────────────────┐
│  Browser (React 19)      │     │  Express 5 API           │
│  frontend/               │     │  backend/                │
│  :5173                   │────▶│  :3000/api               │
│                          │     │                          │
│  pages, 4 games, QueenB  │     │  routes                  │
│  TanStack Query          │     │    ▼                     │
│  i18next                 │     │  controllers (zod)       │
└────────────┬─────────────┘     │    ▼                     │
             │                   │  services (the rules)    │
             │                   │    ▼                     │
             │                   │  repositories            │
             │                   └────────────┬─────────────┘
             │                                │
             ▼                                ▼
┌──────────────────────────┐     ┌──────────────────────────┐
│  shared/                 │     │  Storage                 │
│  types, stages, the unit │     │  memory (tests)          │
│  template and its checks │     │  JSON file (development) │
└──────────────────────────┘     │  Supabase (Postgres)     │
                                 └──────────────────────────┘
```

### Request Flow

Finishing a game saves its XP:

1. **Page** - Calls `useSaveScore()` (`frontend/src/api/progress.ts`), which sends `PUT /api/me/scores/:unitId/:stage` through `http.ts`
2. **Route & Controller** - `routes/me.routes.ts` gives it to `MeController`, which checks it with zod schemas
3. **Service** - `ProgressService` holds the rule (only the best XP counts) and saves through `ScoresRepository`
4. **Response** - Has the shape of a type in `shared/src/api/progress.ts`, the same one the client reads, and the map shows the new XP

## 📁 Project Structure

```text
BeeSafe/
├── frontend/                       # React app (Vite)
│   ├── src/
│   │   ├── app/                    # Routes (each page is its own bundle)
│   │   ├── api/                    # The only way to call the API
│   │   ├── pages/
│   │   │   ├── map/                # The unit map (home)
│   │   │   ├── closet/             # Bee costumes
│   │   │   ├── certificate/        # End-of-unit certificate
│   │   │   ├── stage/              # The games, and what they share (kit/)
│   │   │   └── teacher/            # Dashboard, educator feed, create unit
│   │   ├── queenb/                 # QueenB's chat bee
│   │   ├── content/he/             # Learning content and QueenB's lines
│   │   ├── i18n/                   # Interface texts (locales/he.json)
│   │   ├── styles/                 # theme.css (colors, fonts), tailwind.css, shared sheets
│   │   └── ...                     # components, effects, hooks, lib, sound, assets, test helpers
│   └── test/                       # Tests that read files (texts, CSS direction, fonts)
│
├── backend/
│   ├── src/
│   │   ├── routes/                 # Method + path → controller
│   │   ├── controllers/            # Check the request, call one service, answer
│   │   ├── services/               # The rules
│   │   ├── repositories/           # Read and save only (local/, postgres/)
│   │   ├── schemas/                # zod request schemas
│   │   ├── middleware/, http/, errors/, config/
│   │   └── container.ts            # The one place that builds everything
│   ├── content/he/                 # Ready-made units and sample feed posts (JSON)
│   ├── data/                       # Development data (git-ignored)
│   └── test/                       # Services, routes (Supertest), repository contracts
│
├── shared/                         # Types and rules for both sides (no build step)
│   ├── src/
│   │   ├── stages.ts               # The stages, in order
│   │   ├── unit/                   # The unit template, its checks and migrations
│   │   ├── api/                    # Request/response types and error codes
│   │   └── model/                  # Saved-data types
│   └── scripts/                    # Generates docs/unit-template.md and the unit types
│
├── e2e/                            # Playwright: the whole app in a browser
│   ├── tests/                      # One spec per page or game
│   └── screens/                    # Screenshot comparison of every page
│
├── eslint-rules/                   # no-hardcoded-text: fails on Hebrew written in code
├── docs/                           # architecture, decisions, development, todo, unit template
└── .github/                        # CI workflow and Dependabot
```

## 🎮 The Games

Every unit has the same four stages, listed once in `shared/src/stages.ts`. The games are named after what they are, not their place in the unit.

| Stage | Name                                       | Game                               | Technology |
| ----- | ------------------------------------------ | ---------------------------------- | ---------- |
| 1     | Investigation file (`phone-investigation`) | A phone investigation              | React      |
| 2     | The Bee Kingdom (`bee-kingdom`)            | A 3D platformer                    | three.js   |
| 3     | Time Machine (`time-machine`)              | Stop at the right moment ("עצור!") | PixiJS     |
| 4     | The Helping Swarm (`swarm`)                | A bee swarm                        | Canvas 2D  |

Every unit plays stage 1 in the phone investigation of `stranger` (`phone-investigation`), except `feed`, which has its own page (`phone-feed`). `stranger` plays Noa's phone, written in full in `frontend/src/content/*/phone-investigation.ts`. A unit written in the template plays the same phone filled with everyday life (`otherUnits.phone` in the same files, the same in every such unit), with its own clues and decoys put in its apps and its links as the pairs to find: `caseFor(unit, content)` in `pages/stage/phone-investigation/case-plan.ts`, as `planFor`, `kingdomPlanFor` and `squadFor` do for stages 2–4. A clue or a decoy says where it is (`screen`: a private chat with `from`, the group, the alerts, a post, the diary), who wrote it and when; a link joins two clues with its right explanation, 2–3 wrong ones and QueenB's hint (template version 5; the rules between the fields are in `shared/src/unit/phone-problems.ts`). Any 3 links explained right solve it, in every unit, and neither the XP nor the links that win come from the unit. A unit without links (written before version 5) links each clue to the next with general explanations. In a unit in the template, a board saved from an earlier visit is offered to start over, and playing again asks first. The phone, the brief, the board, the evidence cards, the honeycomb and the Motion settings are in `pages/stage/phone-kit/`; the phone's colours are the `--phone-*` variables in `frontend/src/styles/theme.css`. When every stage of a unit has a score, the certificate opens as a page of its own (`/units/:unitId/certificate`).

### Local login without Supabase

Run `npm run dev:login` and open <http://localhost:5173>. The demo teacher uses fictional ID `000000001`, and the demo student uses `000000002` in both environments. For local development, both use the password `beesafe-local`. For the live Supabase demo, use the matching role's password from the git-ignored `backend/data/demo-credentials.json` generated by the demo seed script.

All ready-made units are assigned to the local demo student. Use `npm run dev:login:empty` to start with an empty assignment list for the walkthrough. Progress and assignments are in memory and reset on restart. The launcher binds to loopback, rejects production and Supabase settings, and runs independently of `backend/.env`.

## 🌐 API

All routes are under `/api` and return JSON. Health and login are public. The rest use the session cookie. See [docs/architecture.md](docs/architecture.md) for the routes and access rules.

| Area          | Endpoints                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Health        | `GET /health`                                                                                                                  |
| Login         | `POST /auth/login`, `POST /auth/logout`, `GET /auth/session`, `PUT /me/address-form`                                           |
| Units         | `GET /units`, `GET /units/:unitId`, `POST /units`                                                                              |
| Player        | `GET /me`, `PATCH /me`, `POST /me/visits`                                                                                      |
| Progress      | `GET /me/scores`, `PUT /me/scores/:unitId/:stage`, `DELETE /me/units/:unitId/progress`, `GET/PUT /me/units/:unitId/state/:key` |
| Educator feed | `GET /feed`, `POST /feed/posts`, `PUT/DELETE /feed/posts/:postId/thanks`, `PUT/DELETE /feed/posts/:postId/save`                |

## 📚 The Content

Change only the text between the quotes; no game code has to be touched.

| What                                   | Where                                                   |
| -------------------------------------- | ------------------------------------------------------- |
| Ready-made units and sample feed posts | `backend/content/he/units.json` and `feed-posts.json`   |
| The texts of each game                 | `frontend/src/content/he/`, a file named after the game |
| Everything QueenB says                 | `frontend/src/content/he/queenb.ts`                     |
| Buttons, labels and messages           | `frontend/src/i18n/locales/he.json`                     |

**To add a unit**, add an object to `units.json`; the server checks it against the template when it starts, and so do the tests. Every field and its limits are in [docs/unit-template.md](docs/unit-template.md), generated by `npm run generate`.

## 🛠️ Available Commands

At the repository root:

| Command                | What it does                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Starts the server and the client (`dev:backend` and `dev:frontend` start one of them)             |
| `npm run dev:login`    | Starts the client and isolated local login without Supabase keys                                  |
| `npm run build`        | Builds the client for production, in `frontend/dist/`                                             |
| `npm run check`        | Formatting, lint, types and every test, in every package                                          |
| `npm test`             | Every package's unit and component tests                                                          |
| `npm run test:e2e`     | The whole app in a browser (Playwright). Once before: `npx playwright install chromium` in `e2e/` |
| `npm run test:screens` | Compares every page with a screenshot made earlier on this computer                               |
| `npm run typecheck`    | Checks the TypeScript in `shared/`, `backend/`, `frontend/` and `e2e/`                            |
| `npm run lint:fix`     | Fixes the ESLint problems that can be fixed automatically                                         |
| `npm run format`       | Formats every file with Prettier                                                                  |
| `npm run generate`     | Writes the unit docs and the unit types from the template                                         |
| `npm run data:reset`   | Deletes the server's development data                                                             |

To run one package's script, name the package: `npm test -w @beesafe/backend`.

## ⚙️ Configuration

### Server

Settings come from the environment, and from `backend/.env` when there is one (copy `backend/.env.example`). Every setting has a default, and a wrong value stops the server with what is wrong.

| Variable                                                        | Default                 | Description                                                                                                                          |
| --------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`                                                      | development             | `development` (readable logs), `production` or `test`                                                                                |
| `HOST`                                                          | 127.0.0.1               | Where the API listens: this computer only                                                                                            |
| `PORT`                                                          | 3000                    | API port                                                                                                                             |
| `CLIENT_ORIGIN`                                                 | `http://localhost:5173` | The one origin a browser may call the API from                                                                                       |
| `DATA_STORE`                                                    | file                    | `file` (`backend/data/dev-data.json`, kept between runs), `memory` (gone when the server stops) or `supabase` (needs `DATABASE_URL`) |
| `TRUST_PROXY_HOPS`                                              | 0                       | How many proxies stand in front of the server                                                                                        |
| `CLIENT_DIR`                                                    | none                    | The built client (`frontend/dist`), served at the same origin as the API. Set when deployed ([docs/deploy.md](docs/deploy.md))       |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `LOGIN_ID_HMAC_KEY` | none                    | Login. Without them it answers 503, and the server does not start in production                                                      |
| `LOG_LEVEL`                                                     | info                    | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`                                                                       |

### Languages

Interface texts are in `frontend/src/i18n/locales/<lang>.json` and learning content in `frontend/src/content/<lang>/`. The site is in Hebrew and Arabic (the ready-made units and the sample feed posts too, from `backend/content/ar/`); English has the login texts so far, and the login page offers it. Add `?lang=en-XA` to an address to see the test language (longer, left-to-right text), and `?lang=he` to go back.

## 🧪 Testing

| Category                     | Where           | Tests         | Description                                                                               |
| ---------------------------- | --------------- | ------------- | ----------------------------------------------------------------------------------------- |
| Frontend                     | `frontend/`     | 472           | Components (Testing Library, jsdom), game rules, API mocks (MSW), texts and CSS direction |
| Backend                      | `backend/`      | 282           | Services, HTTP routes (Supertest), repository contracts                                   |
| Shared                       | `shared/`       | 80            | The unit template, migrations, problems and generated files                               |
| Lint rule                    | `eslint-rules/` | 1             | `no-hardcoded-text`                                                                       |
| **Unit and component total** |                 | **835**       | `npm test`                                                                                |
| End-to-end                   | `e2e/tests/`    | 15 spec files | The whole app in Chromium: client and server together                                     |
| Screenshots                  | `e2e/screens/`  | by hand       | Every page, in Hebrew and the test language                                               |

GitHub runs `npm run check` and the end-to-end tests on every pull request and every push to `main` (`.github/workflows/check.yml`), and Dependabot proposes dependency updates once a week.

## 🤝 Contributing

- Work in pull requests to branches; nobody approves her own PR
- Run `npm run check` before every commit
- Test a game from start to end, with Playwright screenshots on a computer (1280 px) and on a phone (390 px)
- Keep the games light: save data only when a game ends, and take only what you need from a library

How to add a page, an endpoint, a repository or a game is in the [development guide](docs/development.md).

## 👥 Team

| Name  | Area                                                                                           |
| ----- | ---------------------------------------------------------------------------------------------- |
| Shira | Client architecture, the database tables, the AI files and prompt, backup for the time machine |
| Adi   | Server, Supabase and deployment, backup for the bee game                                       |
| Malka | Design, performance checks of libraries                                                        |
| Deema | Game 1, the phone investigation; Arabic translation later                                      |
| Doha  | Game 2, Mario (3D)                                                                             |
| Sara  | Game 3, the time machine; unit content                                                         |

## 🗺️ What Comes Next

- **AI chat** for QueenB through a paid API
- **Arabic and English**, in the interface and in the units
- **A unit generator**: the teacher gives a topic, an audience and sources, and the AI writes the unit

The open tasks are in [docs/todo.md](docs/todo.md), and the plan in [docs/architecture.md](docs/architecture.md#what-comes-next).

## ☁️ Deployment

One Render web service serves the built client and the API at the same origin, as login needs (`render.yaml`). How to create it, the secrets it needs, and how to try the built site locally: [docs/deploy.md](docs/deploy.md).

## 🛡️ Security Notice

Real accounts require Supabase Auth, the session migration and same-origin hosting. Keep the local login launcher on loopback. Store secrets in the ignored `backend/.env`.

## 📄 License

No license has been chosen yet.

## 📚 Additional Documentation

- [Development Guide](docs/development.md) - How the code is built
- [Architecture](docs/architecture.md) - The API, the saved data and security
- [Deployment](docs/deploy.md) - Putting the site online on Render
- [Decisions](docs/decisions.md) - What the team decided, with the reasons
- [Tasks](docs/todo.md) - What is open, and who owns it
- [Unit Template](docs/unit-template.md) - Every field of a unit and its limits (generated)
- [Team Guide](CLAUDE.md) - The product, the stack and the way of working
