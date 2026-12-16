# Architecture

What the API, the saved data and the security rules are, for whoever changes the server or connects Supabase. How to run the app is in the [README](../README.md), and how the code is built and how to add to it is in the [development guide](development.md). The plan of the move to React, with the history of every step, was `docs/fullstack-plan.md`; it is in git history.

## API

All under `/api`, JSON. Every route but `/health` needs `X-Player-Id`: a random ID the browser creates once. Until there is login it tells players apart; it is not security.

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

The request and response types are in `shared/src/api/`. Errors: 400 for a request in the wrong shape (`invalid_request`, with every problem) or without a player ID, 403 for publishing a unit that is not yours, 404 for a unit or a post that does not exist, 422 for a unit outside the template (`invalid_unit`, with its problems) or a visit date that is not today (`invalid_date`). Every code is in `shared/src/api/errors.ts`.

## Data model

What the repositories store. This is the shape the Supabase tables should have, so nothing above the repositories has to change. The file store keeps the same, except that a unit is saved whole, in one `unit` field (`UnitRow` in `local-data.ts`).

```
players        id (uuid), currentUnitId → units, streak, lastVisit (date), beeLook, beeChosen,
               allBeeItemsOpen, allStagesOpen, closetSeen, createdAt
units          id, lang, title, templateVersion, rich, content, createdBy → players (empty = ready-made), createdAt
stageScores    playerId, unitId, stage (1–4), bestXp, updatedAt          one per (playerId, unitId, stage)
stageState     playerId, unitId, key, value, updatedAt                  one per (playerId, unitId, key)
feedPosts      id (uuid), kind ('unit' | 'lesson'), unitId → units, title, summary, authorName,
               authorRole, color, grade, tags, classes, demoThanks, say, peek, gain, parts,
               createdBy → players, createdAt
feedReactions  playerId, postId → feedPosts, kind ('thanks' | 'save'), createdAt
```

- The types are in `shared/src/model/`, so the client, the services and every repository use the same ones.
- Every repository method is `async`, even in the file store, so a database fits the same interface.
- The ready-made units and the sample feed posts are not copied into the file. They are read from `backend/content/he/`, and what was saved is added, so a change in the content shows without resetting anything.

## Security

- **The app is not put on the internet before there is login.** Until then, anyone who knows the address can call the teacher endpoints.
- Before it is on the internet it also needs a rate limit (per player and per IP, stricter on the endpoints that write), and pages in `GET /feed`, which can grow without end.
- Secrets go only in `backend/.env`, which is not in git. There are none today; `backend/.env.example` lists the settings.
- In place today: security headers (`helmet`), CORS only for the client's address, and a limit on the size of a body.

## What comes next

Each gets a plan of its own.

1. **Supabase.** One project, the team's, which already serves the photos of the phone investigation from its public `phone-images` bucket. Migrations from the data model above, with Row Level Security on, and repositories that pass the same contract tests; then `DATA_STORE=supabase`. Services, controllers, routes and the client do not change.
2. **Login**, with the roles student and teacher. The player's ID is linked to the account. Real classes in the dashboard need it; until then the class there is a sample.
3. **Hosting.**
4. **AI.** It needs a paid Claude API key on the server, `/api/ai/*` endpoints with a rate limit, and login first, so only signed-in teachers can use what costs money. The old prompts are in git, at the tag `old-site`.

Open question: should teachers be able to edit the content of the games? It is in files today; it would move to the database.
