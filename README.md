<p align="center">
  <img src="docs/images/hero.webp" alt="BeeSafe: the unit map on a computer, and the phone investigation game on a phone" width="100%">
</p>

<h1 align="center">BeeSafe 🐝</h1>

<p align="center">
  <b>Children practise staying safe online by playing. Teachers see how the class is doing.</b>
</p>

<p align="center">
  <a href="https://beesafe-h374.onrender.com"><b>🌐 Live site</b></a> ·
  <a href="presentation/demo.mp4"><b>🎬 Demo video</b></a> ·
  <a href="presentation/README.md"><b>📽️ Presentation</b></a> ·
  <a href="#-quick-start"><b>🚀 Quick start</b></a> ·
  <a href="#-under-the-hood"><b>📐 Architecture</b></a>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6.0-3178C6">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB">
  <img alt="Node" src="https://img.shields.io/badge/node-24-339933">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-black">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-4-38BDF8">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-0.187-black">
  <img alt="PixiJS" src="https://img.shields.io/badge/PixiJS-8-E72264">
  <img alt="E2E" src="https://img.shields.io/badge/e2e-Playwright-45BA4B">
  <img alt="Status" src="https://img.shields.io/badge/status-hackathon%20prototype-orange">
</p>

<details>
<summary><b>🇮🇱 תקציר בעברית</b></summary>

<div dir="rtl">

**BeeSafe** היא אפליקציית למידה לבטיחות ברשת, בסגנון דואולינגו, שנבנתה להאקתון BeSafe של QueenB.

- **התלמידות** מתקדמות במפה של יחידות. בכל יחידה ארבעה משחקים, וכל משחק מתרגל מיומנות אחרת: להבין את הבעיה, לזהות סימני אזהרה, לעצור בזמן ולעזור לחברה.
- **המורות** רואות את התקדמות הכיתה, מקבלות המלצה מה כדאי לעשות, מכינות שיעור ויוצרות טיוטה של יחידה חדשה בעזרת AI.
- **QueenB** היא הדבורה המלווה. היא נותנת רמזים, וכשמשהו רציני עולה בשיחה היא מפנה למבוגר, למוקד 105 ולער"ן 1201.

כדי להריץ במחשב: <code>npm ci</code> ואז <code>npm run dev:login</code>.

</div>
</details>

---

## 💡 Why BeeSafe

|     | The problem                                                                    | What BeeSafe does                                                     |
| :-: | ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 🎒  | For students, online safety is one more lecture, and little of it stays        | They **practise** it: investigate, spot, stop and help, in four games |
| 🍎  | An engaging lesson is hard to make, and a ready-made one may not fit the class | A teacher chooses a topic and an age, and gets a **draft to review**  |
| 🧭  | It is hard to know what a class needs next                                     | The class page shows the numbers, and **suggests one thing to do**    |

It was built for the QueenB BeSafe hackathon (23/12/2026). The site is in Hebrew and Arabic, right to left, on computers and phones.

> [!WARNING]
> **A prototype, not for children yet.** QueenB's chat must not reach children before a professional approves its safety words, and nothing in the code hides it. See [docs/todo.md](docs/todo.md).

## 🎮 Four Games, Four Skills

Every unit has the same four games, in the same order. The games do not know the story: they build themselves from the unit's content, so a new topic needs no new code.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/game-investigation.webp" alt="Two pieces of evidence from a phone are linked, and the right explanation is chosen" width="100%">
      <h3>1 · Investigation File 🔎</h3>
      <b>Understand the problem.</b> Search a whole phone (chats, photos, mail, image search), collect evidence, and find what connects it.<br><sub>React · Motion</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/game-kingdom.webp" alt="The bee runs and jumps through a 3D world, and messages appear above the creatures" width="100%">
      <h3>2 · The Bee Kingdom 👑</h3>
      <b>Spot the warning signs.</b> A 3D platformer where every creature carries a message: is it safe, or a red flag?<br><sub>three.js</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/game-time-machine.webp" alt="A chat runs inside a hive-shaped machine, and a warning sign is stopped in time" width="100%">
      <h3>3 · Time Machine ⏳</h3>
      <b>React in time.</b> A chat runs in front of you. Press or call out "עצור!" (stop!) at the moment it goes wrong.<br><sub>PixiJS · speech recognition</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/game-swarm.webp" alt="The bee and her swarm fly between bubbles, and cover a harmful one with honey" width="100%">
      <h3>4 · The Helping Swarm 🍯</h3>
      <b>Support a friend.</b> Fly to what helps her, and cover what hurts with honey.<br><sub>Canvas 2D</sub>
    </td>
  </tr>
</table>

Four units are ready, in Hebrew and in Arabic:

| Unit                                      | Topic                                       |
| ----------------------------------------- | ------------------------------------------- |
| **הזר הנחמד מדי** · The Too-Nice Stranger | Strangers who get close, step by step       |
| **מילים שפוגעות** · Words That Hurt       | Bullying, and what the people around can do |
| **מה אני משתפת** · What I Share           | What posts and location give away           |
| **הפיד ואני** · My Feed and Me            | Self-image, likes and screen time           |

## 🎒 For Students

<table>
  <tr>
    <td width="50%"><img src="docs/images/student-map.webp" alt="The student's map: units, the four games as honeycomb cells, and XP" width="100%"><br><b>A map</b> of the assigned units, with XP and a daily streak</td>
    <td width="50%"><img src="docs/images/closet.webp" alt="The closet, where the bee is dressed with items opened by XP" width="100%"><br><b>A closet</b>: XP opens new looks for the bee</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/certificate.webp" alt="A certificate with the student's name and the four skills she practised" width="100%"><br><b>A certificate</b> with her name when a unit is done</td>
    <td width="50%"><img src="docs/images/dark-mode.webp" alt="The student's map in dark mode" width="100%"><br><b>Dark mode</b>, and texts in the form of address she chose</td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/phones.webp" alt="On a phone: the map, the investigation game, the closet, and the map in Arabic" width="92%">
  <br><sub>The same site on a phone. On the right: Arabic.</sub>
</p>

### 🐝 QueenB, the Guide

<table>
  <tr>
    <td width="34%"><img src="docs/images/queenb-chat.webp" alt="A student writes that someone threatens her, and QueenB refers her to an adult, to 105 and to 1201" width="100%"></td>
    <td valign="top">

QueenB is on the map, in the closet and in every game.

- **Hints, not answers.** She knows which game the student is in.
- **Safety first.** Every message goes through a safety check before anything else. A disclosure gets a fixed reply with an adult, the **105** hotline and **ERAN 1201**, and no AI is asked.
- **Nothing is saved.** The chat is not stored or logged.
- **AI is optional.** The AI chat is built and is **off by default**. Without it she answers with ready-made lines.

</td>
  </tr>
</table>

## 🍎 For Teachers

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/teacher-class.webp" alt="The class page: a suggestion at the top, the average progress, and how many students did each game" width="100%"><br><b>The class at a glance.</b> The progress of a unit, and one suggestion about the whole class, with no student names in it</td>
    <td width="50%" valign="top"><img src="docs/images/teacher-lesson.webp" alt="A 15-minute lesson plan with an opening, an activity, a discussion and safety messages" width="100%"><br><b>A lesson plan</b> of 10, 15 or 20 minutes, to edit and print. The safety parts are locked</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/images/teacher-draft.webp" alt="The review screen of a unit draft: four games to approve, and a pencil next to every text" width="100%"><br><b>A new unit from a topic.</b> The teacher reads, edits and approves each of the four games before the draft is saved</td>
  </tr>
</table>

<sub>All the names and numbers in the pictures are made up. The unit draft is the local sample, written without AI.</sub>

## 🧠 AI Writes. Our Code Decides.

AI is behind a check on both sides, and the games, the map and the class page need no AI at all.

**The unit generator** gives the teacher a draft only after it passes every check:

```mermaid
flowchart LR
  A["🍎 Topic, age<br/>and wishes"] --> B["🤖 AI draft"]
  B --> C{"Structure<br/>valid?"}
  C -- yes --> D{"Safety rules<br/>pass?"}
  C -- "no: what to fix" --> B
  D -- "no: what to fix" --> B
  D -- yes --> E["✏️ Teacher edits<br/>and approves"]
  E --> F["💾 Saved draft"]
  classDef ai fill:#E9DDFF,stroke:#6F4BD8,color:#2B2150
  classDef human fill:#FFE08A,stroke:#C98A12,color:#2B2150
  classDef code fill:#D3EEFC,stroke:#2C7DA0,color:#2B2150
  class B ai
  class A,E human
  class C,D,F code
```

It tries up to three times. If no draft passes, the teacher gets an error, never an invalid unit.

**QueenB's chat** asks the AI last, and checks what comes back:

```mermaid
flowchart LR
  M["💬 Message"] --> S{"Safety<br/>check"}
  S -- "a disclosure" --> H["☎️ Fixed reply:<br/>adult, 105, 1201"]
  S -- fine --> K{"Ready-made<br/>answer?"}
  K -- yes --> R["🐝 Reply"]
  K -- no --> G["Game context<br/>without the answers"]
  G --> A["🤖 AI reply"]
  A --> V{"Reply<br/>check"}
  V -- pass --> R
  V -- fail --> Q["🐝 Ready-made line"]
  classDef ai fill:#E9DDFF,stroke:#6F4BD8,color:#2B2150
  classDef safe fill:#FFD6DE,stroke:#B3214A,color:#2B2150
  classDef code fill:#D3EEFC,stroke:#2C7DA0,color:#2B2150
  class A ai
  class S,H safe
  class K,G,V code
```

Limits per teacher, per student and for the whole server keep the cost under control. The unit generator and the lessons never send the AI a student’s name, a class or anyone’s progress.

## 🚀 Quick Start

You need [Node.js](https://nodejs.org/) 24 (the version is in `.nvmrc`; 22.22 and later also work). No keys and no database are needed.

```bash
npm ci            # install, from the repository root
npm run dev:login # start the server and the site
```

Open <http://localhost:5173> and log in with a made-up account:

| Who        | ID number   | Password        |
| ---------- | ----------- | --------------- |
| 🎒 Student | `000000002` | `beesafe-local` |
| 🍎 Teacher | `000000001` | `beesafe-local` |

These passwords work only on your computer. Everything is in memory, and is gone when the server stops. The local server listens to this computer only, and does not read `backend/.env`.

To start with no assigned units, for a walkthrough from the teacher's side, run `npm run dev:login:empty`. On the live site the demo accounts have other passwords, from the git-ignored `backend/data/demo-credentials.json` that the seed script makes.

## 📐 Under the Hood

```mermaid
flowchart TB
  subgraph Browser["🖥️ Browser · frontend/"]
    P["Pages<br/>React 19 · Tailwind"]
    G["4 games<br/>three.js · PixiJS · Canvas"]
    Q["QueenB"]
    H["API client<br/>TanStack Query"]
    P --> H
    G --> H
    Q --> H
  end
  subgraph Server["⚙️ Server · backend/ · Express 5"]
    R["Routes"] --> C["Controllers<br/>zod"]
    C --> S["Services<br/>the rules"]
    S --> D["Repositories"]
  end
  H -- "/api · session cookie" --> R
  D --> DB[("Supabase Postgres<br/>or a file, or memory")]
  S -. optional .-> AI["🤖 OpenAI"]
  SH["📦 shared/<br/>types, unit template<br/>and its validator"]
  Browser -.- SH
  Server -.- SH
```

| Layer              | What we use                                                                         |
| ------------------ | ----------------------------------------------------------------------------------- |
| **Client**         | React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind, Motion, i18next |
| **Games**          | three.js (3D), PixiJS (2D), Canvas 2D, Web Speech                                   |
| **Server**         | Node.js 24, Express 5, zod, helmet, pino                                            |
| **Data and login** | Supabase: Postgres and Auth                                                         |
| **AI**             | OpenAI, on the server only                                                          |
| **Quality**        | Vitest, Testing Library, MSW, Supertest, Playwright, ESLint, Prettier               |
| **Hosting**        | Render: one service for the site and the API                                        |

### Request Flow

Finishing a game saves its XP:

1. **Page** - Calls `useSaveScore()` (`frontend/src/api/progress.ts`), which sends `PUT /api/me/scores/:unitId/:stage` through `http.ts`
2. **Route & Controller** - `routes/me.routes.ts` gives it to `MeController`, which checks it with zod schemas
3. **Service** - `ProgressService` holds the rule (only the best XP counts) and saves through `ScoresRepository`
4. **Response** - Has the shape of a type in `shared/src/api/progress.ts`, the same one the client reads, and the map shows the new XP

### Project Structure

```text
BeeSafe/
├── frontend/                 # The React app (Vite)
│   ├── src/
│   │   ├── app/              # Routes (each page is its own bundle)
│   │   ├── api/              # The only way to call the API
│   │   ├── pages/
│   │   │   ├── map/, closet/, certificate/, account/, login/, welcome/
│   │   │   ├── stage/        # The four games, and what they share (kit/)
│   │   │   └── teacher/      # Class home, students, units, lessons, create unit
│   │   ├── queenb/           # QueenB's chat bee
│   │   ├── content/          # Learning content and QueenB's lines (he/, ar/)
│   │   ├── i18n/             # Interface texts (locales/)
│   │   └── styles/           # theme.css (colors, fonts) and shared sheets
│   └── test/                 # Tests that read files (texts, CSS direction, fonts)
├── backend/
│   ├── src/
│   │   ├── routes/           # Method + path → controller
│   │   ├── controllers/      # Check the request, call one service, answer
│   │   ├── services/         # The rules
│   │   ├── repositories/     # Read and save only (local/, postgres/)
│   │   ├── generation/       # The unit generator: prompt, policy, limits, providers
│   │   ├── queenb/           # The AI chat: safety, context, ready-made answers
│   │   ├── insights/         # What a class's numbers say to its teacher
│   │   ├── lessons/          # Lesson plans, and fitting them to a request
│   │   └── container.ts      # The one place that builds everything
│   ├── content/              # Ready-made units and lessons (JSON)
│   └── test/
├── shared/                   # Types, the unit template and its checks, for both sides
├── supabase/                 # Database migrations and access checks
├── e2e/                      # Playwright: the whole app in a browser
├── eslint-rules/             # no-hardcoded-text: fails on Hebrew written in code
├── presentation/             # The hackathon presentation and the demo video
└── docs/                     # Architecture, development, deployment, decisions
```

## 📚 Reference

<details>
<summary><b>🛠️ Commands</b></summary>

At the repository root:

| Command                | What it does                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Starts the server and the client (`dev:backend` and `dev:frontend` start one of them)                           |
| `npm run dev:login`    | Starts the client and isolated local login without Supabase keys                                                |
| `npm run dev:chat`     | The same local login, with QueenB's chat server on. It answers with a fixed test line, unless a provider is set |
| `npm run build`        | Builds the client for production, in `frontend/dist/`                                                           |
| `npm run check`        | Formatting, lint, types and every test, in every package                                                        |
| `npm test`             | Every package's unit and component tests                                                                        |
| `npm run test:e2e`     | The whole app in a browser (Playwright). Once before: `npx playwright install chromium` in `e2e/`               |
| `npm run test:screens` | Compares every page with a screenshot made earlier on this computer                                             |
| `npm run typecheck`    | Checks the TypeScript in `shared/`, `backend/`, `frontend/` and `e2e/`                                          |
| `npm run lint:fix`     | Fixes the ESLint problems that can be fixed automatically                                                       |
| `npm run format`       | Formats every file with Prettier                                                                                |
| `npm run data:reset`   | Deletes the server's development data                                                                           |

To run one package's script, name the package: `npm test -w @beesafe/backend`.

</details>

<details>
<summary><b>🌐 API</b></summary>

All routes are under `/api` and return JSON. Health and login are public. The rest use the session cookie. The access rules are in [docs/architecture.md](docs/architecture.md).

| Area                            | Endpoints                                                                                                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health                          | `GET /health`                                                                                                                                                        |
| Login                           | `POST /auth/login`, `POST /auth/logout`, `GET /auth/session`, `PUT /me/address-form`                                                                                 |
| Units                           | `GET /units`, `GET /units/:unitId`, `POST /units`, `PUT /units/:unitId`, `POST /units/validate`, `POST /units/generate`, `POST /units/:unitId/publish`               |
| Player                          | `GET /me`, `PATCH /me`, `POST /me/visits`                                                                                                                            |
| Progress                        | `GET /me/scores`, `PUT /me/scores/:unitId/:stage`, `DELETE /me/units/:unitId/progress`, `GET/PUT /me/units/:unitId/state/:key`                                       |
| QueenB                          | `POST /queenb/chat`                                                                                                                                                  |
| Teacher classes                 | `GET /teacher/classes`, `GET /teacher/classes/:classId/progress`, `GET /teacher/classes/:classId/insights`, `POST /teacher/classes/:classId/assignments`             |
| Class lessons                   | `GET /teacher/classes/:classId/lessons`, `GET .../lessons/availability`, `POST .../lessons`, `GET/PATCH .../lessons/:lessonId`, `POST .../lessons/:lessonId/rewrite` |
| Educator feed (no page uses it) | `GET /feed`, `POST /feed/posts`, `PUT/DELETE /feed/posts/:postId/thanks`, `PUT/DELETE /feed/posts/:postId/save`                                                      |

</details>

<details>
<summary><b>⚙️ Configuration</b></summary>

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
| `OPENAI_API_KEY`                                                | none                    | The key of the unit generator, the class lessons and QueenB's chat. A secret: every call costs money                                 |
| `GENERATION_PROVIDER`                                           | mock                    | Who writes unit drafts: `mock` (one fixed sample, no AI and no cost) or `openai`, with `GENERATION_MODEL` and `GENERATION_MODERATOR` |
| `QUEENB_CHAT_ENABLED`                                           | false                   | Turns on the server side of QueenB's AI chat. The client also has to be built with `VITE_QUEENB_CHAT=on`                             |
| `QUEENB_CHAT_PROVIDER`                                          | fake                    | `fake` (a fixed test line), `openai`, or `gemini` (local tests only)                                                                 |

**AI unit generation, class lessons and QueenB's chat** have more settings, all explained in [backend/.env.example](backend/.env.example).

</details>

<details>
<summary><b>✏️ Changing texts and content</b></summary>

Change only the text between the quotes; no game code has to be touched.

| What                                   | Where                                                      |
| -------------------------------------- | ---------------------------------------------------------- |
| Ready-made units and sample feed posts | `backend/content/he/v5-units/*.json` and `feed-posts.json` |
| The texts of each game                 | `frontend/src/content/he/`, a file named after the game    |
| Everything QueenB says                 | `frontend/src/content/he/queenb.ts`                        |
| Buttons, labels and messages           | `frontend/src/i18n/locales/he.json`                        |

Every unit supplies all four generic games in one version 5 document. See the [unit authoring contract](docs/unit-authoring-contract.md) for content, validation and translations.

**Languages.** Interface texts are in `frontend/src/i18n/locales/<lang>.json` and learning content in `frontend/src/content/<lang>/`. The site is in Hebrew and Arabic (the ready-made units and the sample feed posts too, from `backend/content/ar/`); English has the login texts so far, and the login page offers it. Add `?lang=en-XA` to an address to see the test language (longer, left-to-right text), and `?lang=he` to go back.

</details>

<details>
<summary><b>🧪 Testing</b></summary>

| Category    | Where           | Description                                                                                      |
| ----------- | --------------- | ------------------------------------------------------------------------------------------------ |
| Frontend    | `frontend/`     | Components (Testing Library, jsdom), game rules, API mocks (MSW), localization and CSS direction |
| Backend     | `backend/`      | Services, HTTP routes (Supertest) and repository contracts                                       |
| Shared      | `shared/`       | v5 unit validation, authoring examples and the phone catalog                                     |
| Lint rule   | `eslint-rules/` | `no-hardcoded-text`                                                                              |
| End-to-end  | `e2e/`          | Chromium tests for the app, generic games and PostgreSQL rehearsal                               |
| Screenshots | `e2e/screens/`  | Visual checks at desktop and mobile sizes                                                        |

Run `npm test` for the frontend, backend, shared and lint-rule tests.

GitHub runs `npm run check` and the end-to-end tests on every pull request and every push to `main` (`.github/workflows/check.yml`), and Dependabot proposes dependency updates once a week.

</details>

<details>
<summary><b>☁️ Deployment and security</b></summary>

One Render web service serves the built client and the API at the same origin, as login needs (`render.yaml`). How to create it, the secrets it needs, and how to try the built site locally: [docs/deploy.md](docs/deploy.md).

- Passwords are checked by Supabase Auth, and the session is in a secure cookie.
- A teacher can open only the classes she owns, and a student only the units assigned to her.
- Secrets belong in the git-ignored `backend/.env` or in the host's secret settings, never in git.
- Use `npm run dev:login` on your own computer only.

</details>

### Documentation

| Document                                                                         | What is in it                                                       |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [Development guide](docs/development.md)                                         | How the code is built, and how to add a page, an endpoint or a game |
| [Architecture](docs/architecture.md)                                             | The API, the saved data, access rules and security                  |
| [Unit authoring contract](docs/unit-authoring-contract.md)                       | What a unit holds, and how it is checked and translated             |
| [Deployment](docs/deploy.md)                                                     | Putting the site online on Render                                   |
| [Decisions](docs/decisions.md) · [Tasks](docs/todo.md) · [Team guide](CLAUDE.md) | What the team decided, what is open, and how we work (in Hebrew)    |
| [Presentation](presentation/README.md)                                           | How to open and run the hackathon presentation                      |

## 🗺️ What Comes Next

- [ ] A professional's approval of QueenB's safety words, in Hebrew and in Arabic
- [ ] A publish button for a unit a teacher created. The server can publish; the screen only saves a draft
- [ ] The whole site in English. Today only the login page is
- [ ] More games to choose from

All the open tasks are in [docs/todo.md](docs/todo.md).

## 🤝 Contributing

- Work in pull requests to branches; nobody approves her own PR
- Run `npm run check` before every commit
- Test a game from start to end, with Playwright screenshots on a computer (1280 px) and on a phone (390 px)
- Keep the games light: save data only when a game ends, and take only what you need from a library

How to add a page, an endpoint, a repository or a game is in the [development guide](docs/development.md).

## 👥 Team

| Name                                                                       | What she built                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shira Taviv**<br>[@Shirayt](https://github.com/Shirayt)                  | • **System architecture**<br>• **First working demos of all the games**<br>• **AI unit generator design**, with Adi<br>• Time machine game<br>• Supabase database and Render deployment<br>• Presentation                                                       |
| **Adi Cohen**<br>[@Adidoshka](https://github.com/Adidoshka)                | The move from the demos to a full-stack TypeScript app · login, sessions, and assigning units to classes · the unit template (v5) and units on Postgres · the AI unit generator, designed with Shira · the certificate page · the bee swarm's opening and honey |
| **Deema Abobaker**<br>[@deema-abobaker](https://github.com/deema-abobaker) | The phone investigation: design, apps and content · the Arabic translation · QueenB's AI chat and its safety dictionary · the student's home page, welcome and phone layout · the teacher's unit review screen                                                  |
| **Doaa Kadaan**<br>[@dmsk2003](https://github.com/dmsk2003)                | Class topic alerts: the teacher sees which topics the class raises with QueenB, with no names ([in review](https://github.com/Shirayt/BeeSafe/pull/54))                                                                                                         |
| **Malka Doutsch**<br>[@MalkyDoutsch](https://github.com/MalkyDoutsch)      | The teacher's side: class home, students and units pages · a class that belongs to one teacher · class insights with weekly snapshots · lesson plans, adapted with AI                                                                                           |

Our mentor: **Sapir**.

## 📄 License

No license has been chosen yet.
