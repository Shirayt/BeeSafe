# BeeSafe — Authentication, users, classes and assignments

**Implementation plan · 17 December 2026 · Hackathon target 23 December 2026**

The product decisions below define the first release. The provider, session design, schema, API and rollout are proposals to validate during implementation. This document describes planned work. See [architecture](architecture.md) for the current system, [development](development.md) for conventions, [team decisions](decisions.md) for background and [open tasks](todo.md) for the broader backlog.

## 1. Agreed product scope

> **Changed on 19 December 2026:** every class has exactly one owning teacher ([decisions.md](decisions.md)). What this plan says about several teachers or co-teachers no longer applies.

| Area               | Decision                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login              | Both students and teachers enter an Israeli ID number (תעודת זהות) and password on the same page. Use fictional identities for the demo.         |
| Provisioning       | Assume an external authority has supplied accounts, credentials, organizations, classes and memberships. Simulate it with a seed script.         |
| Roles              | Student and teacher. Resolve the role from the authenticated account.                                                                            |
| Organizations      | Schools, QueenB and other educational programs. Each class belongs to one organization.                                                          |
| Membership         | A person may belong to several classes across organizations. A class can have several teachers.                                                  |
| Student experience | One personal map combining assigned units from all active classes. Students can choose units in any order. Keep the four games within each unit. |
| Rewards            | XP, QueenB customization and achievements follow the student across classes. Certificates belong to the student and unit.                        |
| Teacher experience | Create or discover units, assign them to classes and see progress for those classes and assignments.                                             |
| Administration     | No self-registration, role picker, school selection, join codes, account management or organization administration UI.                           |
| Future integration | Keep external authentication and roster synchronization separate from learning data.                                                             |

The hackathon simulates provisioning. No Ministry of Education connection, API availability or permission to use real student records is assumed.

## 2. Educational hierarchy

```mermaid
flowchart TD
    School[בית ספר הרצל] --> A[Class 5A]
    School --> B[Class 5B]
    Program[QueenB] --> C[Herzliya group]
    Program --> D[Tel Aviv group]
    A --> Sarah[Teacher Sarah]
    B --> Sarah
    A --> Noa[Student Noa]
    C --> Noa
    C --> Adi[Instructor Adi]
    A --> Dima[Teacher Dima]
    D --> Dima
```

Noa uses one identity and one QueenB character in school and QueenB. Sarah can switch between two classes. Dima co-teaches one class with Sarah and teaches a separate group. Organization membership alone gives no access to other classes.

Derive the organizations a person participates in from active class memberships for now. Introduce organization-level membership when staff need permissions outside a class. Archive classes to preserve history when an academic year ends.

## 3. Login and navigation

Use BeeSafe's existing typography, colors, QueenB artwork, RTL layout and responsive styles. Keep translated strings in the existing content system.

```text
                 🐝 BeeSafe
                ברוכים הבאים

                תעודת זהות
                [             ]

                סיסמה
                [             ]  👁

                [    כניסה    ]

          בעיה בכניסה? פנו לאחראי
```

1. On opening the app, load the current session through `GET /api/me`. Show a loading state until the result is known.
2. Send anonymous users to the login page. Keep service failures distinguishable from an expired session.
3. Submit the ID and password to Express over HTTPS. Use a generic failure message for invalid credentials or an inactive account.
4. Resolve the active player and role on the server. Ask how the user prefers to be addressed before continuing to the student's map or teacher's dashboard.
5. Offer a class selector inside the teacher dashboard. No class selection is needed during student login.
6. Provide an accessible account menu and explicit logout on shared devices.

### לשון פנייה / صيغة المخاطبة — form of address in Hebrew and Arabic

**Requirement.** Personalize how BeeSafe addresses the signed-in person. No gender or age question is needed. Keep this preference separate from the interface language, role and class membership.

**Proposed first-login experience for both roles**

> **איך לפנות אליך?**
>
> - לשון נקבה — ״בחרי יחידה״
> - לשון זכר — ״בחר יחידה״
>
> אפשר לדלג ולשנות את הבחירה בהמשך בהגדרות החשבון.

- Start provisioned profiles with `address_form = null`. Ask once after successful authentication, including when arriving via a deep link. Never infer a choice from the person's name or ID.
- Save `feminine`, `masculine` or `neutral` through `PATCH /api/me`. The **דילוג** action saves `neutral` so the prompt does not repeat. Use neutral wording such as ״בחירת יחידה״ before a choice or after skipping. Allow changes from **הגדרות חשבון ← לשון פנייה**.
- Await the save, update the profile query and resume the authorized destination. If saving fails, offer retry or continue with neutral wording for this visit. Keep the preference private to the account, including on shared devices.
- Apply one account preference to both Hebrew and Arabic. Localize the prompt and settings in each language. Switching languages preserves the choice without repeating the prompt. English can use the same wording for everyone.
- Use i18next context variants for direct address. For example, Arabic can use ״اختاري وحدة״, ״اختر وحدة״ or the neutral label ״اختيار وحدة״. Neutral means wording that avoids gendered address. Review each language independently, including content outside locale files, game instructions, feedback, QueenB hints, certificates and teacher screens. Preserve character dialogue and the speaker's own voice.

## 4. Authentication provider and identity mapping

### Provider decision

| Option                 | Fit for BeeSafe                                                                                      | Trade-off                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Supabase Auth          | Existing Supabase infrastructure, password handling, administrative provisioning and session support | Password login uses email or phone, so a national-ID login needs an adapter |
| Clerk                  | Native username support and managed authentication                                                   | Adds a provider and requires a separate identity mapping strategy           |
| Custom password system | Full control of identifiers                                                                          | Adds password storage, recovery and session maintenance responsibilities    |

**Decided on 17 December 2026: Supabase Auth.** The proof of concept (`npm run auth:check`) passed with a fictional account. See [Supabase password login](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [server-side user creation](https://supabase.com/docs/reference/javascript/auth-admin-createuser) and [Clerk sign-in options](https://clerk.com/docs/guides/configure/auth-strategies/sign-up-sign-in-options).

### Three identifiers

| Identifier          | Use                                                                    |
| ------------------- | ---------------------------------------------------------------------- |
| Israeli ID number   | User-entered login name only                                           |
| BeeSafe player UUID | Stable application identity for scores, units, memberships and rewards |
| Supabase Auth UUID  | Provider account linked to the player through a unique mapping         |

Treat the ID as a string. Define one normalization and validation function for provisioning and login. Preserve leading zeros, validate the nine-digit format and test the accepted input rules. Use a text field with a numeric keyboard hint.

Proposed lookup flow:

1. Compute a keyed HMAC over the normalized ID on the server. Store the digest and key version in a restricted identity table. Keep the key separate from the database. A plain hash is vulnerable to enumeration over the small identifier space.
2. Resolve a randomly generated opaque alias such as `u_7f3b8a12@auth.beesafe.example`. Use an appropriate controlled domain in a real deployment. Never derive the alias from the ID.
3. Authenticate the alias and submitted password through Supabase Auth. Confirm that the returned provider user matches the expected active player.
4. Keep the original ID out of application storage, URLs, logs, analytics, dashboards and response bodies. Treat the digest as sensitive personal data.
5. Plan key rotation through trusted reprovisioning or versioned lookup during login. A digest alone cannot be converted to one produced by a new key.

Provision accounts through a server-only administrator process. Disable public signup at the provider. Keep administrative credentials outside the browser and use a separate client for ordinary authentication. Password recovery goes through the provisioning administrator because internal aliases have no user inbox. Do not persist or log plaintext passwords.

## 5. Architecture and sessions

```mermaid
sequenceDiagram
    participant U as User
    participant F as React
    participant B as Express
    participant P as PostgreSQL
    participant A as Supabase Auth
    U->>F: Enter ID and password
    F->>B: POST /api/auth/login
    B->>P: Resolve keyed lookup
    P-->>B: Internal alias and expected identity
    B->>A: Verify credentials
    A-->>B: Provider session
    B->>P: Resolve active player and create session
    B->>A: End provider session
    B-->>F: Set opaque session cookie
    F->>B: GET /api/me
    B-->>F: Authorized profile
    F-->>U: Open map or dashboard
```

React handles presentation, session-aware navigation and TanStack Query caching. Express owns identity resolution, session checks, permissions and application operations. Supabase Auth handles password verification only. PostgreSQL holds educational relationships and game data.

### Recommended session design

- Use a high-entropy opaque session ID in a host-only `HttpOnly`, `Secure` cookie with an appropriate `SameSite` policy and path. Prefer a same-origin frontend and API.
- Use Supabase only to verify the password. End its session immediately and never store its tokens. Store a digest of the app session ID. Rotate the session ID on login and check expiry and active account status on every request.
- Protect state-changing requests against CSRF, including login and logout. Restrict allowed origins. Configure credentialed requests explicitly if frontend and API run on different origins.
- Start with no persistent “remember me”, 2 hours of inactivity and a maximum of 8 hours. Validate these defaults with actual lesson lengths. Account for active gameplay that makes no API calls. Background polling should not keep abandoned sessions alive.
- Outside a game, clear private client state on expiry and return to login with an explanation. During a game, do the same until the deferred recovery flow below exists, and warn that unsaved progress may be lost.

### Session expiry during a game

**Deferred until after the first demo** (decided on 17 December 2026). The rest of this section describes the later work.

1. When a game starts, issue a short-lived recovery handle bound to the session and player. Renew it during authorized play. Send a throttled activity signal only after recent input in a visible game. Keep the absolute session limit.
2. On expiry or a session-related 401, pause gameplay and block interaction with an opaque password dialog over the mounted game. Suspend other authenticated requests. Keep the game and any pending final score in memory only.
3. Submit the handle and password to the proposed rate-limited `POST /api/auth/reauthenticate` endpoint. Resolve the original account server-side. Never retain the national ID or password in the browser. Verify the password, consume the handle, establish a fresh session and recheck player identity and assignment access before resuming.
4. Retry a pending best-score save once for the same player and unit. Show success only after server confirmation. If the save fails, show the unsaved status and offer a manual retry while authorized.
5. On cancellation, logout, account change, lost access or recovery timeout, discard the result and clear private state before leaving the game. Warn before voluntary cancellation. Closing or reloading the tab loses unsaved in-memory progress.

- On logout, invalidate the local session immediately, expire the cookie, cancel outstanding queries and mutations where possible, clear caches and reset user-specific state. Prevent late responses from repopulating a previous user's cache. Test other tabs and browser back navigation.

See [Supabase sessions](https://supabase.com/docs/guides/auth/sessions) and [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## 6. Database relationships

```mermaid
erDiagram
    AUTH_USERS o|--|| PLAYERS : authenticates
    PLAYERS ||--o| LOGIN_IDENTITIES : identifies
    PLAYERS ||--o{ APP_SESSIONS : opens
    ORGANIZATIONS ||--o{ CLASSES : contains
    PLAYERS ||--o{ CLASS_MEMBERS : participates
    CLASSES ||--o{ CLASS_MEMBERS : includes
    CLASSES ||--o{ ASSIGNMENTS : receives
    PLAYERS ||--o{ ASSIGNMENTS : creates
    UNITS ||--o{ ASSIGNMENTS : assigned
    PLAYERS ||--o{ STAGE_SCORES : earns
    UNITS ||--o{ STAGE_SCORES : tracks
    PLAYERS ||--o{ STAGE_STATE : saves
    UNITS ||--o{ STAGE_STATE : contains
    PLAYERS o|--o{ UNITS : authors
    UNITS ||--o{ UNIT_TRANSLATIONS : translated
    PLAYERS o|--o{ FEED_POSTS : publishes
    PLAYERS ||--o{ FEED_REACTIONS : reacts
    FEED_POSTS ||--o{ FEED_REACTIONS : receives
```

Preserve the [initial migration](../supabase/migrations/20261216203410_initial_tables.sql). Extend `players` and retain `units`, `unit_translations`, `stage_scores`, `stage_state`, `feed_posts` and `feed_reactions`. Keep unit IDs as text and application player IDs as UUIDs.

## 7. Proposed schema

### Extend `players`

| New field      | Type        | Rule                                                                                                         |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
| `auth_user_id` | uuid        | Unique provider mapping, nullable for legacy rows during migration                                           |
| `display_name` | text        | Required for provisioned accounts                                                                            |
| `role`         | text        | Constrained to `student` or `teacher` for provisioned accounts                                               |
| `address_form` | text        | Nullable, constrained to `feminine`, `masculine` or `neutral`. Null means the first-login prompt is pending. |
| `is_active`    | boolean     | Require an explicitly provisioned active account for access                                                  |
| `updated_at`   | timestamptz | Maintain on update                                                                                           |

Preserve `id`, `current_unit_id`, `streak`, `last_visit`, `bee_look`, `bee_chosen`, `all_bee_items_open`, `all_stages_open`, `closet_seen` and `created_at`. Review the profile update allowlist so clients cannot set role, provider identity, activation or developer unlock flags. Revalidate the current unit against active assignments.

### New tables

| Table                      | Fields and constraints                                                                                                                                                                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Private `login_identities` | `player_id uuid` primary key referencing players, `identifier_digest bytea` unique, `auth_alias text` unique, `key_version smallint`, `created_at timestamptz`                                                                                           |
| `organizations`            | `id uuid` primary key, `name text`, `type text` constrained to school/program/other, `is_active boolean`, created and updated timestamps                                                                                                                 |
| `classes`                  | `id uuid` primary key, `organization_id uuid` FK, `name text`, optional `academic_year text`, creation and optional archive timestamps                                                                                                                   |
| `class_members`            | `id uuid` primary key, `class_id uuid` FK, `player_id uuid` FK, `joined_at timestamptz`, optional `left_at timestamptz`                                                                                                                                  |
| `assignments`              | `id uuid` primary key, `class_id uuid` FK, `unit_id text` FK, `assigned_by uuid` FK to players, `assigned_at timestamptz`, optional `due_at` and `archived_at` timestamps                                                                                |
| Private `app_sessions`     | Session ID digest, player FK, created and last-active timestamps. The server applies both time limits and deletes ended sessions. When game recovery is built, add nullable `recovery_handle_digest bytea unique` and `recovery_expires_at timestamptz`. |

Keep the raw recovery handle only in game memory. Retain the digest through a short grace period after ordinary session expiry without extending session access. Clear it atomically on successful use and invalidate it on replacement, logout, revocation or recovery timeout.

Use non-null constraints for required values. Keep all timestamps timezone-aware. Add indexes for active memberships by player and class, assignments by class and unit, class organization and session expiry.

```sql
create unique index class_members_one_active
  on class_members (class_id, player_id) where left_at is null;

create unique index assignments_one_active
  on assignments (class_id, unit_id) where archived_at is null;
```

Derive the membership role from the player. If a teacher later needs to be a learner in another class, introduce membership-specific roles. Preserve ended membership rows so a person can rejoin without erasing history.

Keep provider-specific database dependencies isolated so local repositories and PGlite tests can run without a hosted Auth schema.

## 8. Authorization

The backend authenticates the player, checks the role and verifies access to the requested resource. Never accept the acting player or teacher ID from the client.

| Action                                                   | Student            | Teacher                             |
| -------------------------------------------------------- | ------------------ | ----------------------------------- |
| View profile and memberships                             | Own                | Own                                 |
| View map, play games and save XP                         | Own assigned units | Preview only, no student saves      |
| Customize QueenB and view certificates                   | Own                | Relevant completion summaries only  |
| View roster and dashboard                                | No                 | Active classes taught               |
| View educational progress                                | Own                | Relevant class assignments only     |
| Create units and access educator feed                    | No                 | Yes, subject to content permissions |
| Assign, edit deadlines and archive                       | No                 | Authorized classes and units        |
| View other users' answers, private chats or national IDs | No                 | No                                  |
| Manage accounts, roles or rosters                        | No                 | No                                  |

Check active organization, class, membership and assignment status at request time. Prevent access through direct links as well as lists. The [unit catalog](../backend/src/services/units-v5-catalog.service.ts) handles shared-post lookups. Separate student assignment access from teacher preview, ownership and publication rules. Apply these checks to unit reads, score writes, stage-state reads and writes, resets and current-unit selection.

Use a dedicated dashboard response. Never send another student's raw profile, unrelated units, other memberships, global XP, answers, evidence or QueenB conversations. A teacher in one class has no implicit access to other classes in the organization.

## 9. Student map and duplicate assignments

Build the map from active assignments across the student's active memberships. Group by unit ID on the server. Return the relevant class names and deadlines for each unit. Open any assigned unit directly, preserve progress when switching units and keep completed assigned units available for replay. Provide a friendly empty state when the student has no assignments.

| Unit          | Assigned by    | Due             | Progress |
| ------------- | -------------- | --------------- | -------- |
| הזר הנחמד מדי | ה׳1 and QueenB | 24/12 and 28/12 | 4/4      |
| דימוי עצמי    | ה׳1            | 26/12           | 2/4      |
| בריונות ברשת  | QueenB         | 30/12           | 0/4      |

**Recommended duplicate policy.** One map entry keeps both assignments. Show the earliest outstanding deadline first and retain the other deadline in the details. Completion satisfies both teachers' assignments. If one assignment is archived, the other still grants access. Award XP only through the existing best-score rule.

Suggested display order is in-progress units, incomplete units by nearest deadline, undated incomplete units, then completed units. This ordering does not lock any unit. Keep each unit's existing game flow and certificate rules.

## 10. Progress, XP and certificates

The [progress service](../backend/src/services/progress.service.ts) keeps the best score per `(player_id, unit_id, stage)`. Continue storing stage-specific state separately. Move the [completion calculation](../frontend/src/lib/finished-units.ts) to `shared/` so the map, dashboard and certificate use the same definition.

| Stages with a saved score | Completion                      |
| ------------------------- | ------------------------------- |
| 0                         | No completed stages             |
| 1                         | 25%                             |
| 2                         | 50%                             |
| 3                         | 75%                             |
| 4                         | Complete, certificate available |

Count distinct required stages, including a valid zero score. A score for the final game alone does not establish completion. A student with no saved score may already have in-progress game state. Avoid disclosing that state to teachers.

The four games are Phone Investigation, Bee Kingdom, Time Machine and Swarm. Keep the certificate separate from the game stages.

**Proposed simplification.** Prior completion counts when the same unit is assigned again. Compute assignment progress from membership, assignment and stage scores without an `assignment_progress` table. Revisit this for mandatory repeats, attempt history, grades, content versioning or completion after a particular date. Best-score timestamps alone cannot establish the original completion date.

**Reset policy to validate.** The current reset deletes scores and state. Prefer replay that preserves best XP, earned rewards and completion. Reset only temporary game state where needed. Define historical certificate access when the last assignment ends separately from active game access.

## 11. Teacher experience

### Dashboard

Replace demo data with the teacher's authorized classes. Show organization and class together, for example `בית ספר הרצל · ה׳1`. Provide loading, empty and error states for teachers without classes, classes without students and classes without assignments.

Show roster size, active assignments, upcoming deadlines and counts of students with all, some or no completed stages. For a selected unit, calculate class completion as students with all four scores divided by active students. Show an empty state for zero students.

| Student | הזר הנחמד מדי | דימוי עצמי |
| ------- | ------------- | ---------- |
| נועה    | 4/4           | 2/4        |
| מאיה    | 4/4           | 4/4        |
| יעל     | 3/4           | 0/4        |

Noa's separate QueenB assignment is omitted from her school dashboard. Restrict student detail drawers and aggregate metrics to the same scope.

### Assign from the creator or educator feed

1. Create, review and save a unit, or preview an accessible unit from the educator feed.
2. Select one or more active classes taught by the current teacher.
3. Optionally choose a deadline. Convert the school-local due date consistently to an instant and display it in the intended timezone.
4. Recheck permissions for the unit and all selected classes on the server.
5. Insert all assignments in one atomic SQL statement. Return a clear conflict for duplicates and avoid duplicate units or feed posts on retry.
6. Refresh teacher assignment data and student maps. Preserve the existing separation between sharing a feed post and assigning a unit.

Recommended defaults include active assignments for newly joined students, continued access after a deadline, and archiving that preserves progress. Validate the policy for editing another co-teacher's assignments.

## 12. Backend implementation

Keep the existing routes → controllers → services → repositories structure. Wire dependencies through [container.ts](../backend/src/container.ts).

| Location under `backend/`            | Proposed work                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `scripts/seed-demo.ts`               | Provision fictional users, memberships, assignments and progress                                       |
| `src/auth/`                          | Provider interface, Supabase adapter, digests and login limits                                         |
| `src/middleware/`                    | Replace `player-id.ts` with authentication and role checks                                             |
| `src/routes/` and `src/controllers/` | Auth, classes, assignments and dashboard endpoints                                                     |
| `src/services/`                      | Access, classes, assignments and dashboard services. Update players, progress, units and feed services |
| `src/repositories/`                  | Identity, organization, membership and assignment contracts with PostgreSQL and local implementations  |
| `src/app.ts`                         | Cookie handling, CSRF and origin checks, public login and health routes, protected API routes          |

Use a provider interface with one operation: verify an alias and a password. Supply a deterministic test provider through dependency injection. Keep test authentication unavailable in deployed production settings. A future federated provider may need a redirect and callback while reusing player resolution and permissions.

Replace the browser-generated `X-Player-Id` flow. Remove the header from CORS configuration, HTTP clients and tests. Requests supplying only the old header must fail. Stop implicitly creating authenticated players on reads or score writes. Resolve an existing provisioned account instead.

## 13. API contracts

All paths below include the existing `/api` prefix in deployment.

| Method | Path                                 | Behavior                                                                                                                             |
| ------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/auth/login`                        | Verify ID and password, establish session                                                                                            |
| POST   | `/auth/logout`                       | End the current session                                                                                                              |
| GET    | `/auth/session`                      | Display name, role and form of address of the signed-in person                                                                       |
| PUT    | `/me/address-form`                   | Save the form of address                                                                                                             |
| POST   | `/auth/reauthenticate`               | Deferred with game recovery. Verify the original player's password and consume the single-use handle before issuing a fresh session. |
| GET    | `/me`                                | Safe authenticated profile and role                                                                                                  |
| PATCH  | `/me`                                | Allowlisted personal preferences                                                                                                     |
| GET    | `/me/classes`                        | Own active classes                                                                                                                   |
| GET    | `/me/assignments`                    | Student map grouped by unit                                                                                                          |
| GET    | `/classes/:classId`                  | Authorized class details                                                                                                             |
| GET    | `/classes/:classId/students`         | Class teacher roster                                                                                                                 |
| GET    | `/classes/:classId/progress`         | Class teacher progress summary                                                                                                       |
| GET    | `/classes/:classId/assignments`      | Class teacher assignment list                                                                                                        |
| POST   | `/assignments`                       | Assign one unit to one or more classes                                                                                               |
| PATCH  | `/assignments/:assignmentId`         | Update a deadline                                                                                                                    |
| POST   | `/assignments/:assignmentId/archive` | Archive an authorized assignment                                                                                                     |

Example profile response, with identifiers shortened for readability:

```json
{
  "player": {
    "id": "player-uuid",
    "displayName": "נועה",
    "role": "student",
    "addressForm": "feminine",
    "streak": 7
  }
}
```

Example creation request:

```json
{
  "unitId": "stranger",
  "classIds": ["class-a-uuid", "class-b-uuid"],
  "dueAt": "2026-12-24T21:59:59Z"
}
```

Example map response:

```json
{
  "units": [
    {
      "unitId": "stranger",
      "title": "הזר הנחמד מדי",
      "completedStages": 2,
      "totalStages": 4,
      "assignments": [
        { "className": "ה׳1", "dueAt": "2026-12-24T21:59:59Z" },
        { "className": "קבוצת הרצליה", "dueAt": "2026-12-28T21:59:59Z" }
      ]
    }
  ]
}
```

Keep existing `/me/visits`, `/me/scores`, `/me/scores/:unitId/:stage` and `/me/units/:unitId/state/:key` routes with verified identity and resource permissions. Restrict or redesign `DELETE /me/units/:unitId/progress`. Authorize unit listing, direct reads, creation and all educator feed endpoints.

| Status | Meaning                                                              |
| ------ | -------------------------------------------------------------------- |
| 400    | Invalid input                                                        |
| 401    | Invalid credentials or missing/expired session                       |
| 403    | Permission denied                                                    |
| 404    | Missing resource or inaccessible resource whose existence is private |
| 409    | Duplicate active assignment                                          |
| 422    | Content validation failed                                            |
| 429    | Too many attempts                                                    |

## 14. Frontend and shared contracts

Follow the current [React Router configuration](../frontend/src/app/routes.tsx) and lazy-loading conventions. Resolve session state before student loaders start fetching private data.

| Route                        | Access                                                                |
| ---------------------------- | --------------------------------------------------------------------- |
| `/login`                     | Anonymous users                                                       |
| `/`                          | Student map or redirect to teacher dashboard                          |
| `/closet`                    | Student                                                               |
| `/units/:unitId/stages/:n`   | Student with an active assignment                                     |
| `/units/:unitId/certificate` | Student with verified completion, subject to historical access policy |
| `/teacher/dashboard`         | Teacher                                                               |
| `/teacher/create-unit`       | Teacher                                                               |
| `/teacher/feed`              | Teacher                                                               |
| `/teacher/preview/:unitId`   | Authorized teacher, isolated from student saves                       |

- Add session state and helpers under `frontend/src/auth/`. Model loading, anonymous and authenticated states. In-game reauthentication comes with the deferred recovery. Use one authoritative profile query.
- Extend `frontend/src/api/` with auth, classes, assignments and dashboard clients. Remove the browser identity helper. Centralize credentialed requests and expiry handling.
- Add a login page, account menu and class selector. Replace demonstration data in the map, teacher dashboard, creator and educator feed assignment flows.
- Scope TanStack Query keys by player and class. Clear private data on account changes. Invalidate changed assignment and dashboard queries. Refetch on map entry and focus. Consider periodic refresh for the demo before adding realtime subscriptions.
- Add role, profile, classroom, organization, membership, assignment, assigned-unit and progress types to `shared/src/model/`. Define public request and response contracts under `shared/src/api/` and shared completion logic under `shared/src/progress/`.
- Keep private provider credentials and lookup data in the backend. Use the [unit authoring contract](unit-authoring-contract.md) for unit validation.

## 15. Security and privacy before deployment

- Use HTTPS, secure cookies, input validation, rate limits, generic login failures, CSRF protection and restricted origins. Redact credentials, IDs, lookup values, cookies and tokens from application, proxy and error logs.
- Separate development, demo and production secrets and data. Keep privileged provisioning credentials out of the browser and repository.
- Enable Row Level Security on new application tables and restrict direct database access. The current owner connection can bypass RLS. Enforce application permissions in Express and plan a least-privileged runtime database role distinct from migration and provisioning roles.
- Use fictional people, credentials and identity numbers for the hackathon. Before processing real children's IDs, review institutional authority, necessity, privacy, security, access, retention, deletion and applicable educational requirements. A keyed lookup remains sensitive.
- Keep conversational QueenB gated from children pending the separate safety wording and response review in [open tasks](todo.md).

## 16. Migration strategy

1. Add timestamped migrations for player accounts, organizations, classes, memberships and assignments in PR 1. Add session storage in PR 2. Preserve existing keys and test against both empty and populated databases.
2. Provision fictional Auth accounts, player links, restricted identity records, organizations, classes, memberships and assignments. Verify the links before enabling login.
3. Replace browser identity with server sessions and deploy authorization checks together. Remove implicit player creation from authenticated operations.
4. Preserve legacy players and game records pending a trusted migration decision. Never link a browser UUID automatically to the next person who signs in on a shared computer.
5. Verify existing scores, stage state, customization and authored content remain associated with the original player UUIDs. Back up before production migration and rehearse recovery in a disposable environment.

## 17. Fictional demo environment

| Entity        | Target                                                |
| ------------- | ----------------------------------------------------- |
| Organizations | בית ספר הרצל and QueenB                               |
| Teachers      | 3                                                     |
| Classes       | ה׳1, ה׳2, קבוצת הרצליה, קבוצת תל אביב                 |
| Students      | About 60, including 5–10 with multiple classes        |
| Assignments   | About 8 using prepared content                        |
| Progress      | Completed, partial, untouched and no-assignment cases |

Sarah teaches both school classes. Adi teaches the Herzliya group. Dima teaches the Tel Aviv group and co-teaches ה׳1. Include Noa in both school and QueenB, Maya with all work complete, Tamar midway through a game, Yael with no completed stages, Lia with duplicate assignments and Shira with no assignments.

Proposed commands are `npm run db:seed` and `npm run db:seed:demo`. Implement a repeatable script restricted to designated environments. Reconcile partial runs across Auth and PostgreSQL, avoid overwriting unrelated records and deliver generated credentials through a protected local channel. Do not commit credentials or print them to shared logs.

## 18. Verification plan

Use Vitest, Supertest, PGlite and Playwright. Keep the core suite independent of a hosted Auth instance and separately verify the provider adapter in an isolated environment.

| Area          | Acceptance tests                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login         | Both roles, leading zeros, malformed input, incorrect password, unknown ID, disabled account, rate limits and generic failures                   |
| Sessions      | Expiry during gameplay, logout, stale browser tabs, back navigation, CSRF checks and account isolation                                           |
| Authorization | Deny student teacher actions, unassigned direct links, cross-student data access, unrelated teachers, ended memberships and old identity headers |
| Assignments   | Single and multiple classes, transaction failure, duplicate requests, distinct deadlines, archiving, new members and map empty state             |
| Progress      | Preserve best score, count zero scores, require all four stages, avoid duplicate XP, preserve replay rewards and restrict teacher reporting      |
| Migration     | Existing records survive, unlinked players cannot sign in, seed reruns are safe and no real identifiers appear in responses or logs              |

### End-to-end demonstrations

1. **Teacher to student and back.** A teacher assigns a unit, logs out and a student signs in, opens the unit and completes a stage. The teacher signs back in and sees updated progress.
2. **Shared computer.** Student A opens the map and closet, then logs out. Student B signs in and sees only their own information, including after navigating back.
3. **Multiple organizations.** Two teachers assign the same unit. The student sees one entry, completes all four games and earns one certificate. Both authorized teachers see completion. Neither sees unrelated assignments.
4. **No assigned content.** A student sees an empty state and cannot start an unassigned game through a direct link.

Run `npm run check`, `npm run build` and `npm run test:e2e`. Capture desktop (1280px) and mobile (390px) screenshots. Play affected games from start to finish. Record intermittent failures with full output following the team's existing guidance.

## 19. Implementation roadmap

Deliver the first demo milestone in section 20 across these PRs before taking on their remaining scope.

### Phase 0 — Authentication feasibility

- [x] Provision a fictional account with an opaque alias and verify ID lookup in memory.
- [x] Validate password sign-in, provider identity matching, Supabase session creation, renewal and logout.
- [ ] Confirm the browser receives no private mapping or provider credentials.
- [ ] Confirm provider settings, administrative recovery and the approach for shared devices before committing to the adapter.

The standalone `npm run auth:check` passed the first two checks and deleted the test account. Public signup was still open on the last run. The script reports this as TODO even when it exits successfully. Supabase Auth was chosen, and in-game recovery was deferred until after the first demo.

### PR 1 — Educational data model

Branch `data/classes-and-assignments`. Keep the existing player UUIDs and game records. Add separate migrations for account fields and educational relationships, with the indexes and active-row uniqueness rules in section 7.

#### Accounts and local data

- [ ] Keep provider IDs, activation status and identity lookup fields in a backend-only account type. The current [profile response](../shared/src/api/me.ts) returns a whole `Player`. Explicitly select public fields for every profile response and test the serialized JSON. A narrower TypeScript type alone does not remove fields at runtime.
- [ ] Upgrade the strict [local data format](../backend/src/repositories/local/local-data.ts) from 2 to 3. Add account and educational collections, initialize old players as inactive and preserve scores, stage state and customization. Chain the existing 1 → 2 upgrade into 2 → 3. Validate the final shape and test both paths.
- [ ] Allow null provider ID, display name and role for legacy players. Make `is_active` non-null with default false for existing and new players. Require a provider UUID, a nonblank name and a valid non-null role for active accounts. Enforce this in PostgreSQL and local validation, including explicit null checks in SQL.
- [ ] Keep `auth_user_id` unique without a foreign key to `auth.users`, which is absent from PGlite. The diagram shows a logical relationship. PR 2 must match the verified provider UUID to the expected active player at login.
- [ ] Create `private.login_identities` in a restricted, unexposed schema. Enforce `identifier_digest bytea NOT NULL CHECK (octet_length(identifier_digest) = 32)` with a unique constraint. Grant no browser access. Omit role-specific revokes from the shared migration because PGlite lacks Supabase's `anon` and `authenticated` roles.

#### Classes and assignments

- [ ] Reject blank organization, class and supplied player names. Require `left_at IS NULL OR left_at >= joined_at`. Keep timestamp fields timezone-aware.
- [ ] Use `ON DELETE RESTRICT` from classes to organizations, from memberships to classes and players, and from assignments to classes, teachers and units. Archive classes and assignments or deactivate organizations and players to preserve history. Test each blocked parent deletion, including references from ended memberships and archived records.
- [ ] The [database interface](../backend/src/repositories/postgres/db.ts) exposes individual queries. Insert all requested classes with one parameterized multi-row statement. Reject duplicate input and map active-assignment uniqueness conflicts to a domain error for HTTP 409. Never silently skip conflicting rows. Validate the entire batch before committing a local write.

#### Acceptance checks

- [ ] Run the same repository contracts against local storage and PostgreSQL. Include a mixed batch with one conflicting class and verify zero new assignments persist.
- [ ] Replace the [seven-table assertion](../backend/test/repositories/postgres-repositories.test.ts) with checks for the expected public table names and RLS on every public table. Verify private identity access separately.
- [ ] Apply the original migration, insert a player with scores, then apply PR 1 migrations. Verify the original UUID and scores survive, the account is inactive and activation without required fields fails. Also test an empty database.
- [ ] On Supabase, verify that `private` is absent from the exposed schemas and that neither `anon` nor `authenticated` has effective schema usage or table access, including inherited grants.
- [ ] Update [architecture.md](architecture.md) in this PR with the new tables, privacy boundary, storage upgrade and atomic assignment behavior.

### PR 2 — Authentication and login

Suggested branch `auth/login-and-sessions`.

Part 1 is the server, and part 2 the login page and the removal of `X-Player-Id`.

- [x] Add `app_sessions`. Check the verified provider UUID against the expected active account before creating a session.
- [x] Implement provider integration, identity lookup, sessions, login, logout and fictional account provisioning on the server.
- [ ] Replace browser-generated identity, add the login UI and resolve the role before navigation.
- [ ] Add the first-login לשון פנייה prompt, profile field, settings control and localized wording for both roles.
- [ ] Test each choice and skipping in Hebrew and Arabic, switching languages, save failure, later changes, persistence across devices and isolation between accounts on a shared computer.
- [ ] Force idle and absolute expiry during gameplay and at final save. Verify a return to login with a warning.
- [ ] Require the client's Origin on every change that uses the session cookie, as the login routes do.
- [ ] Test account changes and cache isolation.

### PR 3 — Roles and classes

Suggested branch `auth/roles-and-classes`.

- [ ] Enforce permissions on game, profile, teacher and feed endpoints.
- [ ] Implement class lists, rosters and the class selector.
- [ ] Test cross-class isolation and membership changes.

Keep PRs 2 and 3 behind the same release boundary until all protected endpoints enforce authorization.

### PR 4 — Assignments and personal map

Suggested branch `learning/assignments-and-map`.

- [ ] Connect the creator and educator feed to real multi-class assignments.
- [ ] Group assigned units, show class attribution and deadlines, allow any unit order and add empty states.
- [ ] Verify replay, reset behavior, XP and certificates.

### PR 5 — Teacher dashboard

Suggested branch `teacher/class-progress`.

- [ ] Replace demonstration data with authorized classes and student summaries.
- [ ] Implement aggregate metrics and assignment completion with loading, empty and error states.
- [ ] Verify co-teacher access and educational privacy boundaries.

### PR 6 — Demo and integration testing

Suggested branch `test/auth-demo-and-e2e`.

- [ ] Populate the fictional environment and prepare the demonstration script.
- [ ] Exercise complete teacher and student journeys on desktop and mobile.
- [ ] Run checks, production build and browser tests.
- [ ] Update architecture, development and environment configuration documentation.

## 20. Hackathon priorities

| Priority              | Scope                                                                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| First demo            | One fictional class, one teacher and one student completing the workflow below                                                                                                                                     |
| After the demo passes | Expand to multiple organizations and classes, co-teachers, duplicate assignments, full roster and dashboard views, in-game recovery                                                                                |
| If time permits       | Deadline indicators, archive UI, filters, additional class metrics, improved preview, new-assignment indicators, password-change UI and live dashboard updates                                                     |
| Later                 | Ministry integration, roster synchronization, organization administrators, provisioning UI, transfers, academic-year rollover, institution reporting, invitations, assignment attempts and independent exploration |

### First demo milestone

**In-game recovery is deferred** (decided on 17 December 2026). The recovery handle, activity signal, password dialog, endpoint and recovery tests move to **After the demo passes**. For the supervised fictional demo, start with a fresh, time-limited session long enough for the walkthrough. Keep logout, account isolation and server-side expiry checks. If the session unexpectedly expires, return to login and warn that unsaved progress may be lost.

**Start here. Expand scope only after this workflow passes end to end.** Verify the provider, seed one fictional class and test login, לשון פנייה and logout. A teacher assigns one unit. A student opens it from the map, completes it and saves progress. The teacher sees completion in a minimal class view. Require server-side authorization, account isolation and safe session expiry before moving on.

Defer automated lookup-key rotation, legacy account linking and advanced dashboard metrics.

## 21. Future integration and open decisions

An external identity provider could authenticate a user while a separate roster integration supplies organizations, classes and memberships. Link verified external identities to stable player UUIDs. Keep assignments, learning units, scores, XP, outfits, certificates and educator posts in BeeSafe. Verify the actual provider protocols, permissions and data agreements before designing the integration.

Confirm these proposed policies before the affected implementation work:

- Does previous completion satisfy every new assignment of the same unit?
- What can students replay or view after their last assignment is archived?
- Can co-teachers edit assignments created by another teacher in the same class?
- Should a deadline remain informational, and what timezone defines the end of a school day?
- How should replay, destructive reset and historical certificates interact?
- Do the proposed session limits work for long classroom games?
- Which legacy accounts, if any, can be linked through trusted evidence?

The release goal is a complete classroom workflow. A teacher assigns a unit, a student finds it on their personal map and completes it, and the teacher sees the appropriate progress without gaining access to other classes or private gameplay data.
