# BeeSafe - Online Safety Learning for Kids

![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6)
![React](https://img.shields.io/badge/React-19-61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Express](https://img.shields.io/badge/Express-5-black)
![Node](https://img.shields.io/badge/node-24-339933)
![Three.js](https://img.shields.io/badge/Three.js-0.187-black)
![PixiJS](https://img.shields.io/badge/PixiJS-8-E72264)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8)
![Tests](https://img.shields.io/badge/unit%20tests-694%20passing-brightgreen)
![E2E](https://img.shields.io/badge/e2e-Playwright-45BA4B)
![Status](https://img.shields.io/badge/status-hackathon%20prototype-orange)

> The team's decisions are in [CLAUDE.md](CLAUDE.md) and [docs/decisions.md](docs/decisions.md).

## 🎯 Overview

BeeSafe is a Duolingo-style learning app about online safety for children, built by a team for the QueenB BeSafe hackathon (23/12/2026). Students play four games with QueenB, a bee who gives hints and answers questions. Teachers get a dashboard, a feed to share units, and a way to create new units. The site is in Hebrew (right to left) and is built to support more languages. The system includes:

- **Four Games** - Phone investigation, a 3D platformer, a time machine and a bee swarm, one per stage of every unit
- **Unit Template** - Every topic is one JSON unit, checked against a versioned JSON Schema, so any topic plays in all four games
- **QueenB** - A chat bee on the map, in the closet and in every game, with ready-made hints and a safety check on every message
- **Student Side** - A map of units, a closet of bee costumes, XP, a daily streak and a certificate at the end of a unit
- **Teacher Side** - A demo dashboard, an educator feed (thanks and saves) and a unit creation flow
- **Express API** - Routes, controllers, services and repositories, with the repositories swappable (a JSON file today, Supabase next)
- **Shared Module** - Types and rules used by both the client and the server
- **Comprehensive Testing** - Unit, component, contract and Playwright end-to-end tests, plus screenshot tests

> **⚠️ Not for children yet:** QueenB's chat must not go to children before its safety words are approved, and nothing in the code hides it yet. See [docs/todo.md](docs/todo.md).

## 🚀 Quick Start

### Prerequisites

[Node.js](https://nodejs.org/) 24 (the version is in `.nvmrc`; 22.22 and later also work).

```bash
# Install dependencies (from the repository root)
npm ci
```

### Setup & Run

1. **Start the server and the client** (one terminal):

   ```bash
   npm run dev
   ```

   > `npm run dev:backend` and `npm run dev:frontend` start only one of them. Both restart or reload on every change.

   The site opens at `http://localhost:5173` and the API at `http://127.0.0.1:3000/api`.

2. **Configure the server** (optional). Every setting has a default, so this step can be skipped:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Play**. Open the site, pick a unit on the map and play its four stages. Progress is saved by the server in `backend/data/dev-data.json`, which is not in git.

4. **Reset your progress** (optional):

   ```bash
   npm run data:reset
   ```

5. **Check your work before every commit**:

   ```bash
   npm run check
   ```

6. **Run the end-to-end tests** (optional, once before: `npx playwright install chromium` in `e2e/`):

   ```bash
   npm run test:e2e
   ```

   > On a busy computer add `-- --workers=3`.

## 📐 Architecture

```text
┌──────────────────────────┐     ┌──────────────────────────┐
│  Browser (React 19)      │     │  Express 5 API           │
│  frontend/               │     │  backend/                │
│  :5173                   │────▶│  :3000/api               │
│                          │     │                          │
│  pages, 4 games, QueenB  │     │  routes                  │
│  TanStack Query          │     │    ▼                     │
│  i18next (he)            │     │  controllers (zod)       │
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
└──────────────────────────┘     │  Supabase (planned)      │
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
│   │   ├── api/                    # The only way to call the API: http.ts, queries, mutations
│   │   ├── pages/
│   │   │   ├── map/                # The unit map (home)
│   │   │   ├── closet/             # Bee costumes
│   │   │   ├── certificate/        # End-of-unit certificate
│   │   │   ├── stage/              # The games and what they share (kit/)
│   │   │   └── teacher/            # Dashboard, educator feed, create unit
│   │   ├── queenb/                 # QueenB's chat bee
│   │   ├── content/he/             # Learning content and QueenB's lines
│   │   ├── i18n/                   # Interface texts (locales/he.json)
│   │   ├── components/             # Shared components
│   │   ├── styles/                 # theme.css (colors, fonts), tailwind.css, shared sheets
│   │   └── ...                     # effects, hooks, lib, sound, assets, test helpers
│   └── test/                       # Tests that read files (texts, CSS direction, fonts)
│
├── backend/
│   ├── src/
│   │   ├── routes/                 # Method + path → controller
│   │   ├── controllers/            # Check the request, call one service, answer
│   │   ├── services/               # The rules
│   │   ├── repositories/           # Read and save only (local/ today)
│   │   ├── schemas/                # zod request schemas
│   │   ├── middleware/, http/, errors/, config/
│   │   └── container.ts            # The one place that builds everything
│   ├── content/he/                 # Ready-made units and sample feed posts (JSON)
│   ├── data/                       # Development data (git-ignored)
│   └── test/                       # Services, routes (Supertest), repository contracts
│
├── shared/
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

## 🔧 Components

### 1. Frontend (`frontend/`)

React 19 with Vite, React Router (data mode) and TanStack Query.

**Key Features:**

- Each page loads on first open, as a bundle of its own, and loads its data in its route loader
- Typed texts with `t('key')`: a key missing from `he.json` is a type error, and ESLint fails on hardcoded Hebrew
- Each page brings its own CSS and removes it when it goes; Tailwind (`tw:` prefix) is for the regular screens
- Nothing is saved in the browser except the language and the player's ID; progress goes through the API
- Logical CSS properties everywhere, so a right-to-left language flips correctly (checked by tests)

### 2. Backend (`backend/`)

An Express 5 API under `/api`, with security headers (helmet), CORS for the client only, request logs with a request ID (pino), and one error shape for every failure.

**Key Features:**

- Requests checked with zod, with every problem reported
- Rules only in services, which know only the repository interfaces
- Repositories pass the same contract tests, so the storage can change without touching anything above them
- Errors as `{ "error": { "code": "unit_not_found", "message": "…" } }`

### 3. Shared Module (`shared/`)

Exports its TypeScript source (no build step), so the browser and the server compile it with their own code.

**Key Files:**

- `src/stages.ts` - The four stages, listed once
- `src/unit/schema.ts` - The unit template (JSON Schema), from which the checks, the limits and the types come
- `src/unit/migrations.ts` - Upgrades a saved unit from an older template version

### 4. QueenB (`frontend/src/queenb/`)

The chat bee. She answers with ready-made lines and has **no AI today**. A message goes through a safety check first, nothing is sent to the API or saved, and the chat of a visit is in memory only. An AI chat through a paid API is planned.

## 🎮 The Games

Every unit has the same four stages. The games are named after what they are, not their place in the unit.

| Stage | Name                                       | Game                               | Technology |
| ----- | ------------------------------------------ | ---------------------------------- | ---------- |
| 1     | Investigation file (`phone-investigation`) | A phone investigation              | React      |
| 2     | The Bee Kingdom (`bee-kingdom`)            | A 3D platformer                    | three.js   |
| 3     | Time Machine (`time-machine`)              | Stop at the right moment ("עצור!") | PixiJS     |
| 4     | The Helping Swarm (`swarm`)                | A bee swarm                        | Canvas 2D  |

> A unit written in the template plays stage 1 on a generic page (`phone-generic`); the unit `feed` has its own (`phone-feed`).

After the four stages, a certificate with the student's name opens as a page of its own (`/units/:unitId/certificate`).

## 🌐 API

All routes are under `/api`, return JSON, and need an `X-Player-Id` header except `/health`. The full table, the saved data and the error codes are in [docs/architecture.md](docs/architecture.md).

| Area          | Endpoints                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Health        | `GET /health`                                                                                                                  |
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

**To add a unit**, add an object to `units.json`; the server checks it against the template when it starts, and so do the tests. Every field and its limits are listed in [docs/unit-template.md](docs/unit-template.md), which is generated by `npm run generate`.

## 🛠️ Available Commands

At the repository root:

| Command                | What it does                                                           |
| ---------------------- | ---------------------------------------------------------------------- |
| `npm run dev`          | Starts the server and the client                                       |
| `npm run build`        | Builds the client for production, in `frontend/dist/`                  |
| `npm run check`        | Formatting, lint, types and every test, in every package               |
| `npm test`             | Every package's unit and component tests                               |
| `npm run test:e2e`     | The whole app in a browser (Playwright)                                |
| `npm run test:screens` | Compares every page with a screenshot made earlier on this computer    |
| `npm run typecheck`    | Checks the TypeScript in `shared/`, `backend/`, `frontend/` and `e2e/` |
| `npm run lint:fix`     | Fixes the ESLint problems that can be fixed automatically              |
| `npm run format`       | Formats every file with Prettier                                       |
| `npm run generate`     | Writes the unit docs and the unit types from the template              |
| `npm run data:reset`   | Deletes the server's development data                                  |

> To run one package's script, name the package: `npm test -w @beesafe/backend`.

## ⚙️ Configuration

### Server Configuration

Settings come from the environment, and from `backend/.env` when there is one (copy `backend/.env.example`). A wrong value stops the server with what is wrong.

| Variable        | Default               | Description                                                                                       |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------- |
| `NODE_ENV`      | development           | `development` (readable logs), `production` or `test`                                             |
| `HOST`          | 127.0.0.1             | Where the API listens. Keep it on this computer until there is login                              |
| `PORT`          | 3000                  | API port                                                                                          |
| `CLIENT_ORIGIN` | http://localhost:5173 | The one origin a browser may call the API from                                                    |
| `DATA_STORE`    | file                  | `file` (`backend/data/dev-data.json`, kept between runs) or `memory` (gone when the server stops) |
| `LOG_LEVEL`     | info                  | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`                                    |

### Languages

Hebrew only today. The interface is in `frontend/src/i18n/locales/<lang>.json` and the learning content in `frontend/src/content/<lang>/`. Hebrew, Arabic and English are planned, in the interface and in the content. Add `?lang=en-XA` to an address to see the test language (longer, left-to-right text), and `?lang=he` to go back.

## 🧪 Testing

| Category                     | Where           | Tests         | Description                                                                               |
| ---------------------------- | --------------- | ------------- | ----------------------------------------------------------------------------------------- |
| Frontend                     | `frontend/`     | 443           | Components (Testing Library, jsdom), game rules, API mocks (MSW), texts and CSS direction |
| Backend                      | `backend/`      | 171           | Services, HTTP routes (Supertest), repository contracts                                   |
| Shared                       | `shared/`       | 80            | The unit template, migrations, problems and generated files                               |
| Lint rule                    | `eslint-rules/` | 1             | `no-hardcoded-text`                                                                       |
| End-to-end                   | `e2e/tests/`    | 13 spec files | The whole app in Chromium: client and server together                                     |
| Screenshots                  | `e2e/screens/`  | by hand       | Every page, in Hebrew and the test language. Not run by GitHub                            |
| **Unit and component total** |                 | **694**       | `npm test`                                                                                |

```bash
npm test                        # every package
npm test -w @beesafe/frontend   # one package
npm run test:e2e                # Playwright
```

GitHub runs `npm run check` and the end-to-end tests on every pull request and every push to `main` (`.github/workflows/check.yml`), and Dependabot proposes dependency updates once a week.

## 🤝 Contributing

- Work in pull requests to branches; nobody approves her own PR
- Run `npm run check` before every commit
- Test a game from start to end, with Playwright screenshots on a computer (1280 px) and on a phone (390 px)
- The performance rule: keep the games light. Save data only when a game ends, and take only what you need from a library

How to add a page, an endpoint, a repository or a game is in the [development guide](docs/development.md).

## 👥 Team

| Name  | Area                                                                      |
| ----- | ------------------------------------------------------------------------- |
| Shira | Client architecture, the AI files and prompt, backup for the time machine |
| Adi   | Server, Supabase and deployment, backup for the bee game                  |
| Malka | Design, performance checks of libraries                                   |
| Deema | Game 1, the phone investigation; Arabic translation later                 |
| Doha  | Game 2, Mario (3D)                                                        |
| Sara  | Game 3, the time machine; unit content                                    |

## 🗺️ What Comes Next

- **Supabase** for the data and for photos, with Row Level Security
- **Login**, with the roles student and teacher
- **AI chat** for QueenB through a paid API, with the safety check first
- **Arabic and English**, in the interface and in the units
- **A unit generator**: the teacher gives a topic, an audience and sources, and the AI writes the unit

See [docs/todo.md](docs/todo.md) for the open tasks and [docs/architecture.md](docs/architecture.md) for the plan.

## 🛡️ Security Notice

⚠️ **The app must not be put on the internet before there is login**

- **No Login Yet** - A random player ID tells players apart; it is not security, and anyone who knows the address can call the teacher endpoints
- **No Rate Limit Yet** - Needed before it is public, together with pages in the feed
- **No Secrets in Git** - Secrets go only in `backend/.env`, which is git-ignored
- **Children's Privacy** - Nothing is sent to an API or saved from QueenB's chat

## 📄 License

No license has been chosen yet.

## 📚 Additional Documentation

- [Development Guide](docs/development.md) - How the code is built, and how to add a page, an endpoint, a repository or a game
- [Architecture](docs/architecture.md) - The API, the saved data, security and what comes next
- [Decisions](docs/decisions.md) - What the team decided, with the reasons
- [Tasks](docs/todo.md) - What is open, and who owns it
- [Unit Template](docs/unit-template.md) - Every field of a unit and its limits (generated)
- [Team Guide](CLAUDE.md) - The product, the stack and the way of working
