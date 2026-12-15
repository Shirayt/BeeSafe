# BeeSafe: the new structure

The target the team decided on (`CLAUDE.md` and `docs/decisions.md`, on the `docs/claude-md` branch):
React with TypeScript on the client, Node.js on the server (routes, controllers, services), content in JSON,
`frontend/` and `backend/` apart. The current site one level up keeps working until each of its screens
moves here, one game at a time. The first game here is the time machine.

```
shared/                 The contracts, used by both sides (plain TypeScript)
  game.ts               Game ids, GameResult, GameProps<Input>: a game gets input, reports onFinish once
  unit.ts               A unit = an ordered list of { gameId, input }. ProgressSubmission
  games/time-machine.ts The input of the time machine, and its check
content/he/units/       The units as JSON. The backend serves them; later they load into Supabase
locales/frontend/       Texts only the new frontend has. The rest still comes from locales/he.js
frontend/               React + TypeScript + Vite
  src/app/              The frame: loads a unit, shows a game, saves its result. i18n
  src/games/registry.ts Game id → component (each loaded on its own)
  src/games/time-machine/
    engine.ts           The rules, no React, no drawing (tested)
    TimeMachine.tsx     The order of the game, in React
    scene/              The screen of the machine in PixiJS. Hebrew in HTMLText
  src/shared/api.ts     The only place that calls the backend
backend/                Node.js 24 + Express, run as TypeScript with no build
  src/routes/           api.ts: GET /api/units, GET /api/units/:id, GET and POST /api/progress
  src/controllers/      Check the request, call a service, answer
  src/services/         units (from content/), progress (in memory until Supabase)
  src/middleware/user.ts  Every request is the demo user until sign-in is chosen
```

## Run it

Two terminals:

```powershell
cd backend; npm ci; npm run dev
```

```powershell
cd frontend; npm ci; npm run dev
```

The game opens at http://localhost:5178 (`?unit=stranger&game=time-machine`). Vite passes `/api` to the
backend on port 8787. In development, `?level=2` starts the time machine at its third screen.

## Checks

- `npm run check` in `frontend/`: tsc and the tests of the rules and of the content.
- `npm run check` in `backend/`: tsc and the API tests.
- `npm run check` at the root: the current site, and `tests/content-json.test.mjs`, which checks every unit
  against its contract and keeps the time machine in JSON equal to `js/content/he/stage-3.js` while the
  current page still uses it.

## A new game

1. Its input in `shared/games/<game>.ts`, with a `<game>Problems` check, and a line in `GameInputs` and
   `INPUT_PROBLEMS` in `shared/unit.ts`.
2. Its content in the unit's JSON, under `games`.
3. A folder in `frontend/src/games/<game>/` whose default export takes `GameProps<Input>`, and a line in
   `registry.ts`. The game never loads or saves by itself: it calls `onFinish` once.

## Left for later

- **Backend (Adi):** a Supabase store with the same interface as `services/progress.ts`, the units in
  Supabase, deployment.
- **Sign-in:** only `backend/src/middleware/user.ts` changes, once Clerk or another option is chosen.
- **Screens:** the map, the closet, sign-in and the dashboard, with Tailwind and a router, in `frontend/`.
- **The time machine:** the room's life, the time tape, the dial (a button for now), the photo from the
  future, sounds, the buddy. Images from the Supabase bucket after PR #4 is merged.
- **Texts:** `locales/he.js` becomes JSON when the current site is retired.
