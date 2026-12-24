# Architecture

What the API, the saved data and the security rules are, for whoever changes the server or connects Supabase. How to run the app is in the [README](../README.md), and how the code is built and how to add to it is in the [development guide](development.md). The plan of the move to React, with the history of every step, was `docs/fullstack-plan.md`; it is in git history.

## API

All routes are under `/api` and return JSON. Health and login are public. Logout can also clear a missing or expired session. All other routes require an active account authenticated by the session cookie. Every write checks the browser Origin.

| Method       | Path                           | Does                                                                         |
| ------------ | ------------------------------ | ---------------------------------------------------------------------------- |
| GET          | `/health`                      | the server is up                                                             |
| POST         | `/auth/login`                  | check an ID number and a password, and start a session (a cookie)            |
| POST         | `/auth/logout`                 | end the session → 204                                                        |
| GET          | `/auth/session`                | who is signed in: player ID, display name, role and form of address          |
| PUT          | `/me/address-form`             | change the form of address of who is signed in                               |
| GET          | `/units?lang=he`               | the assigned units for a student; ready-made and owned units for a teacher   |
| GET          | `/units/:unitId`               | one assigned unit for a student, or an allowed unit for a teacher            |
| POST         | `/units`                       | save a unit a teacher created (checked with the template) → 201 + `Location` |
| GET          | `/me`                          | the player: current unit, streak and bee look                                |
| PATCH        | `/me`                          | change the player: current unit, bee look, what is open (merge patch)        |
| POST         | `/me/visits`                   | count today's visit for the streak                                           |
| GET          | `/me/scores`                   | all of the player's own best XP, including units no longer assigned          |
| PUT          | `/me/scores/:unitId/:stage`    | save XP (the server keeps the best)                                          |
| DELETE       | `/me/units/:unitId/progress`   | reset a unit: its scores and stage state → 204                               |
| GET          | `/me/units/:unitId/state/:key` | what a stage saved (`null` before it saves)                                  |
| PUT          | `/me/units/:unitId/state/:key` | save it                                                                      |
| GET          | `/feed`                        | posts, with the player's thanks and saves                                    |
| POST         | `/feed/posts`                  | publish one of the player's own units → 201                                  |
| PUT / DELETE | `/feed/posts/:postId/thanks`   | thank / take back → 204                                                      |
| PUT / DELETE | `/feed/posts/:postId/save`     | save / take back → 204                                                       |

The request and response types are in `shared/src/api/`. Errors: 400 for a request in the wrong shape (`invalid_request`, with every problem), 403 for teacher-only actions or publishing a unit that is not yours, 404 for a unit or a post that does not exist, 422 for a unit outside the template (`invalid_unit`, with its problems) or a visit date that is not today (`invalid_date`). The login routes also answer 401 (`invalid_credentials`, the same for every reason, or `session_required`), 403 for a change from another site (`origin_forbidden`), 429 (`login_rate_limited`) and 503 when login cannot work now (`auth_unavailable`). Every code is in `shared/src/api/errors.ts`.

### Demo class assignments

Every class has one owning teacher (`classes.owner_id`), and only she can read it or act on it. All three routes below check that in one place (`services/class-access.ts`): a class that is not hers, is archived or is in an inactive organization is answered 404, the same as one that does not exist. A teacher's membership row gives her no access.

`GET /api/teacher/classes` lists the classes the signed-in teacher owns and their assignments, along with ready-made units. The classes come by academic year, newest first (none last), then by name. `POST /api/teacher/classes/:classId/assignments` assigns one ready-made unit. It returns 201 for a new assignment and 200 with `already_assigned` for a repeat. Both routes require a teacher session. The server takes the acting teacher from the session. The teacher's class pages are all about one class, in the teacher's language (Hebrew or Arabic), and the class choice in the header, when she has more than one class, keeps her on the same kind of page:

- `/teacher/classes/:classId`, the class's home: the numbers of one assigned unit, with no student names: the average progress, how many students finished, are in progress or have not started, how many students did 0 to 4 games, how many did each game, and how many visited today, in the last week, or not in 7 days or more. The unit is the only one assigned, else the latest assigned, and with several she can choose one (a choice kept in the page only). The numbers come from the progress route below; the "today" they count from is the day in Jerusalem.
- `/teacher/classes/:classId/students`: a table of the class's students for one unit (the same choice of unit), sorted by name: the games each did, the status (finished, in progress, not started) and the last visit. It can be filtered by status and searched by name in the page, with nothing in the address. It shows no answers, scores or identifiers, and has no way to add students: the roster comes from the demo accounts.
- `/teacher/classes/:classId/units`: assigning a ready-made unit to this class, and each student's progress in each assigned unit.

The Hebrew class assignment strings are drafts for team approval.

The student map uses the same assignment rules. An assignment grants access only while it is unarchived, the class is unarchived, the organization is active and the student membership is current. The server groups active assignments by unit and returns the class name and deadline with the unit. A student with no active assignments receives an empty list and a friendly map state. An inaccessible unit is answered as 404 on direct reads, score writes, stage-state reads and writes, resets and current-unit selection.

Assignment access never filters `GET /api/me/scores`: the player still receives every score she earned, so total XP, closet unlocks and certificate counts survive an archived assignment or ended membership. Unit access remains restricted. A stale saved current unit is harmless: the student map chooses the first currently assigned unit, or the empty state.

`GET /api/teacher/classes/:classId/progress` is available to the class's owner. It returns the assigned unit IDs and, for each active student, the display name, the completed stages and their count, the completion status and the day of the last visit (`lastVisit`, written when the student's map opens, with the browser's date). All four distinct saved stages count, including zero scores. Raw scores, answers, game state and player identifiers stay server-side. The roster and the scores are one query each, so the cost does not grow with the class. `GET /api/teacher/classes` gives each assignment its `assignedAt` and `dueAt`. Three pages read this route (the class's home, the students page and the units page), each with the same client query, which asks again every time a page opens. Hebrew progress copy is a draft for team approval.

### Class lessons

A teacher makes a lesson for her class about an assigned, ready-made unit that has a base lesson. All these routes are under `/api/teacher/classes/:classId/lessons`, require a teacher session and check the class as above.

| Route                     | What it does                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /availability?lang=` | `aiAvailable`, and for each unit a lesson can be made about, the ages it has one for                                         |
| `GET /?unitId=&lang=`     | the class's 20 newest lessons about the unit in that language                                                                |
| `POST /`                  | `{ unitId, lang, duration, ageGroup, focusStage, request }` → 201. No base lesson for that age is 404 `lesson_not_available` |
| `GET /:lessonId`          | one lesson, with the teacher's edits                                                                                         |
| `PATCH /:lessonId`        | `{ revision, texts }`: replaces all the edits. Locked sections cannot be edited                                              |
| `POST /:lessonId/rewrite` | `{ revision, request }`: a new text for the same age, duration and game, which replaces the edits                            |

- A base lesson is one file per unit, age and language: `backend/content/<lang>/lessons/<unitId>.<ageGroup>.json`. A draft is used only when unit drafts are allowed.
- `request` is what the teacher asks the AI for: at most 300 characters, `null` when blank, and 400 with an email, a link or a run of 5 or more digits. The moderator checks it before the model sees it (400 `lesson_request_rejected`). It is never saved or logged, and nothing about a class or a person is added to it.
- The model is called only for a request or a rewrite, and only then does the teacher's limit count (20 a day, one at a time). If its answer cannot be used, a new lesson is saved from the base text with `requestApplied: false`, and a rewrite is 503 and changes nothing.
- Locked sections and each section's `fixedText` are never rewritten.

## Data model

What the repositories store. The Supabase tables are made by [supabase/migrations/](../supabase/migrations/), in snake_case (`best_xp`); the Postgres repositories turn them into the camelCase of the types (`bestXp`). The file store keeps the same shape, except that a unit is saved whole, in one `unit` field (`UnitRow` in `local-data.ts`).

```
players            id (uuid), current_unit_id → units, streak, last_visit (date), bee_look, bee_chosen,
                   all_bee_items_open, all_stages_open, closet_seen, created_at, updated_at,
                   auth_user_id, display_name, role, address_form, is_active
organizations      id, name, type, is_active, created_at, updated_at
classes            id, organization_id → organizations, owner_id → players (a teacher), name, academic_year,
                   created_at, archived_at
class_members      id, class_id → classes, player_id → players, joined_at, left_at
assignments        id, class_id → classes, unit_id → units, assigned_by → players, assigned_at, due_at, archived_at
login_identities   player_id → players, identifier_digest, auth_alias, key_version, created_at       in `private`
app_sessions       session_digest, player_id → players, created_at, last_active_at                   in `private`
units              id, source ('ready' | 'teacher' | 'ai'), status ('draft' | 'review' | 'approved'),
                   original_lang, topic, audience, position (ready-made only), created_by → players, created_at
unit_translations  unit_id → units, lang, template_version, content (the whole unit, jsonb), status, updated_at
                   one per (unit_id, lang)
stage_scores       player_id, unit_id → units, stage (1–4), best_xp, updated_at     one per (player, unit, stage)
stage_state        player_id, unit_id → units, key, value, updated_at              one per (player, unit, key)
feed_posts         id, kind ('unit' | 'lesson'), unit_id → units, title, summary, author_name, author_role,
                   color, grade, tags, classes, demo_thanks, say, peek, gain, parts,
                   position (samples only), created_by → players, created_at
feed_reactions     player_id, post_id → feed_posts, kind ('thanks' | 'save'), created_at
class_lessons      id, class_id → classes, unit_id → units, lang, base_lesson_id, base_lesson_version,
                   duration, age_group, focus_stage, source ('base' | 'adapted'), model, prompt_version,
                   generated (the sections, jsonb), edited_texts (jsonb), revision, created_at, updated_at
```

- Shared game and educational records live in `shared/src/model/`. Account and identity records stay in `backend/src/repositories/education.ts`.
- Every repository method is `async`, even in the file store, so a database fits the same interface.
- **A unit is one version 5 JSON document per language**, with all four stages in `s1` through `s4`. The [unit validator](../shared/src/unit/validate-v5.ts) accepts only version 5. The API rejects older or invalid documents on save, and the repositories omit them on read. Progress is keyed by unit ID and shared across languages.
- The local server loads the catalog from `backend/content/<language>/v5-units/`. PostgreSQL startup reads and validates approved documents without writing to the database. Production startup fails if the validated database catalog lacks an original unit ID or a translated unit and language pair discovered in the bundled files. A language omitted from the bundled catalog is outside this check. Matching IDs and gameplay fields keep progress consistent across languages. Feed post translations come from the separate `feed-posts.json` files.
- Only the server talks to the database. Row Level Security is on in every table, with no policies, so the browser's keys read nothing.
- The Postgres repositories pass the same contract tests as the local ones, on PGlite (Postgres in memory) with the same migrations (`backend/test/repositories/postgres-repositories.test.ts`).

### Accounts, classes and assignments

These repositories prepare the data model for [login and class assignments](plan.md). New and legacy players start inactive. Activation requires a unique provider UUID, a nonblank display name and a student or teacher role. The login service must verify that the provider UUID matches the expected player before issuing a session. The database has no dependency on a provider-specific users table.

The server reads account fields separately from game profiles. All three profile responses pass through the public player schema before serialization. The private table `private.login_identities` stores a player reference, a unique 32-byte keyed digest, an opaque alias, a key version and a creation timestamp. Local storage represents the digest as 64 lowercase hexadecimal characters. Use fictional identities for local development.

Each class belongs to one organization and is owned by one teacher. Memberships connect students to classes; the teacher's own membership row is still made, and nothing reads it for access. The database keeps the owner a teacher with a foreign key from `(owner_id, owner_role)` to `players (id, role)`, where `owner_role` is always `teacher`: while a teacher owns a class, her role cannot change and she cannot be deleted. Ending a membership or archiving an assignment preserves history and frees its active unique key for reuse. Foreign keys restrict deletion of referenced organizations, classes, players and units. Membership lists filter ended memberships and assignment lists filter archived assignments. The `assignments.listActiveByStudent` repository contract additionally checks class archive and organization activation; the local and Postgres implementations run the same tests. Services still check roles and account activation before exposing data.

`assignments.createMany` uses one parameterized PostgreSQL insert for the entire batch. A conflicting active class and unit pair rejects the whole batch with `DuplicateAssignmentError` for the future HTTP 409 response. Local stores validate the draft before replacing the old data. Format 3 adds separate account, identity and education collections. Format 4 adds each class's owner. Older files upgrade one version at a time in memory and persist on the next successful write.

Apply migrations in filename order, and apply a new one before deploying the code that needs it. `20261219120000_class_ownership.sql` fills each class's owner from its one active teacher, and stops, changing nothing, when a class has none or several. After deploying, verify in Supabase that `private` is absent from the exposed schemas. Run the [read-only access check](../supabase/checks/education_access.sql) in the SQL editor. Both role rows must show false for every privilege, including inherited grants. PGlite exercises migrations and RLS flags without those hosted roles.

### Login

The `/login` page restores the session with `GET /api/auth/session`. A 401 shows the sign-in form and a service failure offers a retry. The client keeps the returned account profile in memory. Credentials never go into the query or mutation cache.

When `addressForm` is null, either role can choose how to be addressed or skip. Skipping saves `neutral` through `PUT /api/me/address-form`. The preference can also be changed from the account page after login. The Hebrew strings under `login` are drafts for team approval. Arabic and English are available on this page only.

1. The ID number becomes a digest with a secret key (`LOGIN_ID_HMAC_KEY`), and the digest leads to the account in `login_identities`. The number itself is never saved or logged.
2. Supabase Auth checks the password, under an email address made up for the account. Its session ends at once, and its tokens are not kept.
3. The account must be active and linked to the user Supabase found. Any refusal is the same 401, so the answer does not tell which ID numbers have an account.
4. The server starts a session of its own: 32 random bytes in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production), and only their SHA-256 digest in `app_sessions`. It ends after 2 hours without a request or 8 hours in all, at logout, at the next login in that browser, or when the account is disabled. The local stores keep sessions in memory, so a restart signs everyone out.

- A change that goes by the cookie is taken only from `CLIENT_ORIGIN` (CSRF). The client and the API must be served from one address, as Vite's proxy does in development: CORS here does not let another address send cookies.
- Limits, in 15 minutes: 5 attempts for an ID number, 300 for an address, since a school often has one. They are counted in the memory of one server. Behind a proxy set `TRUST_PROXY_HOPS`, or everyone counts as one address. An attempt that Supabase or the database could not check does not count.
- Supabase has [a limit of its own](https://supabase.com/docs/guides/auth/rate-limits): by default 150 password logins in 5 minutes from one address, up to 30 at once. All of ours come from the server's address, so a class that logs in together can reach it, and gets a 503. Raise it in Supabase before a class uses the app (Authentication → Rate Limits).
- A 503 is logged with a `reason`, a fixed code such as `provider_sign_in_429` or `PostgresError:42P01`; messages of Supabase and the database may quote credentials and are never logged.
- `npm run db:seed:demo` makes the demo accounts in the Supabase project named in `DEMO_PROJECT_REF`. Apply the migrations first.

### Unit access rules

Students can use the map, closet, games and certificates for actively assigned units. Their own profile and historical scores remain available even when an assignment ends. Teachers keep ready-made, owned and feed-shared unit access, and use their own progress. Sharing a unit through the feed API does not open it to a student without a class assignment.

The teacher pages and the feed API are teacher-only. Express applies the teacher check to unit creation and all feed endpoints. No page uses the feed API since the educator feed was removed (20/12/2026). The client opens the certificate after all stages are complete or when the player has all stages open, and direct certificate visits still require access to the unit.

After the address-form prompt, students land on the map and teachers on the dashboard. The account page handles preferences and sign-out. At a session boundary the client discards private queries, cancels in-flight reads and drops the old browser player ID. Existing anonymous rows and progress stay under their original UUIDs, pending a trusted migration. Expiry during a game returns to login with a warning about unsaved progress.

## Security

- The hosted API uses Supabase Auth and should serve from the same origin as the client. The local login launcher uses fictional accounts and loopback.
- Before it is on the internet it also needs a rate limit on the rest of the API (login has one; per player and per IP, stricter on the endpoints that write), and pages in `GET /feed`, which can grow without end.
- Keep local secrets in the ignored `backend/.env`. See `backend/.env.example` for setting names.
- In place today: security headers (`helmet`), CORS only for the client's address, and a limit on the size of a body.

## What comes next

Each gets a plan of its own.

1. **Supabase.** The tables are in place in the team's project (the migration in `supabase/migrations/`), and the Postgres repositories are written and tested. To use it: `DATA_STORE=supabase` and `DATABASE_URL` in `backend/.env` (see `.env.example`). Each stage reads its content from the unit document.
2. **Class progress.** Keep the student assignment rules now in force, then replace demonstration progress with the authorized teacher view in [the plan](plan.md).
3. **Hosting.** One Render web service serves the built client and the API at one origin ([deploy.md](deploy.md), `render.yaml`).
4. **AI.** It needs a paid Claude API key on the server, `/api/ai/*` endpoints with a rate limit, and login first, so only signed-in teachers can use what costs money. The old prompts are in git, at the tag `old-site`.

Open question: should teachers be able to edit the content of the games? It is in files today; it would move to the database.
