# Putting BeeSafe online (Render)

One Render web service runs the API and serves the built client, so the site and `/api` share one origin. Login needs that: its cookie is for that origin only, and the API refuses changes from another one ([architecture.md](architecture.md#login)). The service is described in [`render.yaml`](../render.yaml) at the root of the repository.

## Before it is public

- [ ] **QueenB's chat** must not reach children before its safety words are approved, and nothing in the code hides it yet ([todo.md](todo.md)).
- [ ] **Supabase:** the migrations in `supabase/migrations/` are applied; public sign-up is closed; the login rate limit is raised; the project is not paused ([todo.md](todo.md)).
- [ ] **Accounts:** the demo accounts exist (`npm run db:seed:demo`, [architecture.md](architecture.md#login)).

## Creating the service

1. In Render: **New → Blueprint**, connect the GitHub repository, and choose the branch: `main`, or a branch to try before it is merged (the branch must have `render.yaml`). Render reads `render.yaml`.
2. It asks for the secrets, the same values as in `backend/.env`:
   - `DATABASE_URL`: Supabase → Connect → Connection string → Transaction pooler.
   - `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`: Supabase → Connect → Framework, without the `NEXT_PUBLIC_` prefix.
   - `LOGIN_ID_HMAC_KEY`: the team's key. A new one locks every existing account out.

   They are typed into Render only, never into git or a message.

3. **Apply.** Every push to that branch then builds and deploys again. A service made from a branch to try moves to `main` in its settings (Settings → Build & Deploy → Branch) once the branch is merged.

The service's address is `https://<name>.onrender.com`. The server reads it from `RENDER_EXTERNAL_URL` as its `CLIENT_ORIGIN`; with a domain of its own, set `CLIENT_ORIGIN` to that domain.

## What `render.yaml` sets

| Setting                | Why                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `region: frankfurt`    | Near the Supabase project (eu-central-1)                                                                                                            |
| `plan: free`           | It sleeps after a while without visits, and the next visit waits almost a minute. Before a demo, change it to a paid plan in the service's settings |
| `npm ci --include=dev` | The build tools (Vite, TypeScript) are devDependencies, which `NODE_ENV=production` would leave out                                                 |
| `HOST=0.0.0.0`         | Render reaches the server from outside its machine, at the port in `PORT`                                                                           |
| `TRUST_PROXY_HOPS=1`   | Render's proxy stands in front of the server; without it all users share one login limit                                                            |
| `CLIENT_DIR`           | The built client, `frontend/dist`, from `backend/` where the server starts                                                                          |
| `DATA_STORE=supabase`  | Render's disk is wiped on every deploy, so nothing is kept in a file                                                                                |
| `healthCheckPath`      | Render sends visitors to a new version only when `/api/health` answers                                                                              |

Production reads approved v5 units from PostgreSQL. Startup is read-only and requires a valid original for each unit ID and a valid approved translation for each unit and language pair discovered in the bundled catalog. A missing language directory is outside this check, so verify the release includes both reviewed Hebrew and Arabic catalogs.

Deploy the generic server and client together. Once that release is live and the Blueprint has synced, delete `UNITS_V5` and `VITE_UNITS_V5_DEMO` from the Render dashboard. For rollback, use the archived tools and matching data backup referenced in the [cutover record](phone-catalog.md).

## Enabling QueenB AI chat

After deploying a commit that supports OpenAI in production, set these environment variables on the Render web service:

- `QUEENB_CHAT_ENABLED=true` enables the backend chat endpoint.
- `QUEENB_CHAT_PROVIDER=openai` selects the OpenAI provider.
- `OPENAI_API_KEY` is the backend secret from your OpenAI project.
- `VITE_QUEENB_CHAT=on` enables the client at build time.

Save and redeploy so Render rebuilds the client. To disable the chat, set `QUEENB_CHAT_ENABLED=false` and redeploy.

## After a deploy

- `https://<name>.onrender.com/api/health` answers `{"status":"ok"}`.
- Log in with a demo account and finish one stage: the score is saved in Supabase (`stage_scores`).
- The logs are in Render, one JSON line per request. A login that answers 503 logs a `reason`.

## Trying the built site on this computer

The same server, with the built client, local login and fictional accounts (README, "Local login without Supabase"). In PowerShell, from the repository root:

```powershell
npm run build
$env:CLIENT_DIR = '../frontend/dist'; $env:PORT = '3100'; $env:CLIENT_ORIGIN = 'http://localhost:3100'; npm run dev:login --workspace @beesafe/backend
```

Then open <http://localhost:3100>. Unlike `npm run dev`, this page has the security policy (CSP) of the real site, so a game that breaks under it breaks here too.

## The security policy

Every page and answer carries helmet's CSP: scripts, styles, fonts and requests from the site's own origin only, and images from it, from `data:` URLs and from the Supabase project (`SUPABASE_URL`, for the phone photos). A new source outside these (a font, a script, an image elsewhere) has to be added in `backend/src/app.ts`, or the browser refuses it. PixiJS builds its shaders with `new Function()`, which the policy forbids; the time machine imports `pixi.js/unsafe-eval`, which does the same without it.
