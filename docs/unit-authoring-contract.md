# Unit authoring contract (template version 5)

For whoever builds the unit creation page (and, later, the AI that fills it). It says what a unit is, what is required, what the limits are, how a problem is reported, and which API exists today and which is only planned. Nothing here needs a change to the games: a valid unit plays in all four.

The source of truth is code, not this page. If they differ, the code is right and this page is a bug:

- the shape: `shared/src/unit/unit-v5.ts` (types) and `shared/src/unit/validate-v5.ts` (the rules)
- the numbers: `LIMITS_V5` in `unit-v5.ts`
- the apps, item types, fields and pictures: `shared/src/unit/phone-catalog.ts`
- the problem codes: `shared/src/unit/problems-v5.ts`

Everything above is exported from `@beesafe/shared`, so the page can import it and run the **same validator the server runs**, in the browser, as the teacher types.

## 1. Two examples

Both are valid, and `shared/test/docs/authoring-examples.test.ts` fails if either stops being valid.

- [`docs/examples/unit-minimal.json`](examples/unit-minimal.json): the smallest unit that plays. About 6 clues' worth of story, one app type per clue, no optional parts.
- [`docs/examples/unit-complete.json`](examples/unit-complete.json): every app, every item type, worlds in stage 2, a scripted week in stage 3, QueenB's lines. It is the test fixture `strangerV5()` without `id` and `n`.
- Three whole units written for the contract, in `backend/content/he/v5-units/` (`bully`, `share`, `feed`; each also in `ar/`), are real examples of a case built from the catalog.

## 2. The unit

One JSON object, written in **one language** (`lang`). A translation is a second object with the same structure and only the texts changed (section 8).

| Field             | Required | Notes                                                                                                                 |
| ----------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| `templateVersion` | yes      | The number `5`.                                                                                                       |
| `lang`            | yes      | `he`, `ar` or `en`: the language of every text in the unit.                                                           |
| `title`           | yes      | The unit's name.                                                                                                      |
| `summary`         | yes      | One sentence.                                                                                                         |
| `skills`          |          | Exactly 4, each up to 20 characters (they sit in boxes on the certificate).                                           |
| `s1`              | yes      | Stage 1, the phone investigation (section 3).                                                                         |
| `s2`              | yes      | Stage 2, the Bee Kingdom (section 4).                                                                                 |
| `s3`              | yes      | Stage 3, the time machine (section 5).                                                                                |
| `s4`              | yes      | Stage 4, the swarm (section 6).                                                                                       |
| `id`, `n`, `demo` |          | **Set by the site.** A page that creates a unit leaves them out; the server fills them. `id` is a short English name. |
| `mine`            |          | Set by the site.                                                                                                      |

There is no `rich` field. A field the template does not have is an error (`unknown-field`), usually a misspelled name, and the problem says the closest real name.

Every text is at most **1000 characters**. An ID is a short English name (letters, digits, dashes), at most 40.

### QueenB's lines (every stage, optional)

`opening` (the line at the top of the stage's start screen) and `hints` (up to 20; she gives them one after another). Without them the game uses general lines in the unit's language. **Stage 3 takes `hints` only**: it opens with `story.plea`, and an `s3.opening` is refused (`unknown-field`) because the game would ignore it.

## 3. Stage 1: `s1`, the phone case

A story told by a phone. The student opens apps, collects **clues**, and joins two clues into a **connection** by choosing the right explanation.

| Field              | Required | Notes                                                                                                                                                                                                       |
| ------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brief`            | yes      | `{ title, from, text }` required; `tag` and `steps` (1–6 texts) optional.                                                                                                                                   |
| `items`            | yes      | Everything on the phone (up to 300). See below.                                                                                                                                                             |
| `connections`      | yes      | 4 to 6. Each: `id`, `a`, `b` (two clue IDs), `answer`, `wrong` (**exactly 3**), optional `question`.                                                                                                        |
| `lesson`           | yes      | The line at the end.                                                                                                                                                                                        |
| `threads`          |          | The chats (up to 20): `id`, `name`, `kind` (`private` or `group`), optional `initial`, `color`, `picture`, `status`, `unread`, `lastText`, `lastTime`. Needed only if there are `message` or `draft` items. |
| `notebooks`        |          | Up to 20: `id`, `name`, `preview`.                                                                                                                                                                          |
| `phone`            |          | The phone around the case (clock, today, home, app names and badges, weekdays and months). Without it the catalog's defaults.                                                                               |
| `endTitle`         |          | The headline when the case is solved.                                                                                                                                                                       |
| `fallbackHints`    |          | `{ otherPair, noPair }`, the guidance when two clues do not go together.                                                                                                                                    |
| `opening`, `hints` |          | QueenB's lines.                                                                                                                                                                                             |

Rules that are checked:

- Every item has a unique `id`, an `app` and a `type`, and the type must belong to the app (table below).
- An item is a **clue** with `"clue": true`. The student collects only clues. Ordinary-life types (`event`, `setting`) cannot be clues.
- A connection joins two **different clues**, the same pair may not appear twice (in either order), and its four explanations (the right one and three wrong ones) must not repeat each other.
- A student wins by finding **3** connections. Advice, not a rule: clues in 3–4 apps, every clue used by a connection, wrong explanations about as long as the right one (`adviceV5`).
- References must exist: a message's `threadId`, a comment's `postId`, a note's `notebookId`, a `match`'s `of`.
- The phone has room for one of each: one Instagram profile, one screen-time report, one draft per chat, one own Pixo profile (`only-one`).
- A `picture` must be one of the library's names (below). A name that is not in it comes back with the closest one.

### Apps, item types and their fields

The page should build its forms from `ITEM_TYPES`, `APPS` and `fieldsOfType(type)` in `@beesafe/shared`, not from this table, which is a copy.

| App (`app`)    | Item `type`           | Required fields                                    | Optional fields                                                                                                                   |
| -------------- | --------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `messages`     | `message`             | `text`, `threadId`                                 | `from`, `picture`, `date`, `time`, `detail`, `mine`, `dayLabel`                                                                   |
| `messages`     | `draft`               | `text`, `threadId`                                 | `date`, `time`                                                                                                                    |
| `instagram`    | `post`                |                                                    | `from`, `text`, `picture`, `date`, `time`, `detail`, `likes`                                                                      |
| `instagram`    | `profile`             | `from`                                             | `text`, `picture`, `date`, `detail`, `bio`, `about`, `status`, `daysOnApp`, `friends`, `followers`, `following`, `postCount`, ... |
| `instagram`    | `comment`             | `from`, `text`, `postId`                           | `date`, `time`                                                                                                                    |
| `instagram`    | `story`               | `picture`, `highlight`                             | `text`, `date`, `detail`                                                                                                          |
| `pixo`         | `profile`             | `from`                                             | as the Instagram profile                                                                                                          |
| `pixo`         | `notification`        | `text`                                             | `from`, `picture`, `date`, `time`, `detail`, `initial`                                                                            |
| `gallery`      | `photo`, `screenshot` | `picture`                                          | `text`, `date`, `time`, `location`, `sharedWith`, `searchable`                                                                    |
| `notes`        | `note`                | `text`                                             | `date`, `time`, `notebookId`                                                                                                      |
| `mail`         | `email`               | `from`, `text`, `subject`                          | `picture`, `date`, `time`, `unread`                                                                                               |
| `calls`        | `call`                | `from`, `direction`                                | `text`, `date`, `time`, `threadId`                                                                                                |
| `browser`      | `search`              | `text`                                             | `date`, `time`                                                                                                                    |
| `browser`      | `result`              | `text`                                             | `from`, `picture`, `date`, `time`                                                                                                 |
| `image-search` | `match`               | `text`, `of`, `site`                               | `picture`, `source`, `headline`                                                                                                   |
| `screen-time`  | `usage`               | `dailyAverage`, `hours` (exactly 24 numbers, 0–60) | `text`, `change`, `nightHours`, `mostUsed`                                                                                        |
| `calendar`     | `event`               | `text`, `isoDate`                                  | `time`, `color`                                                                                                                   |
| `settings`     | `setting`             | `text`, `section`                                  | `detail`, `isOn`                                                                                                                  |

`direction` is `incoming`, `outgoing` or `missed`. A date is written `14.03`, a time `18:05`, an `isoDate` `2026-03-14`, a colour `#3FC0B2`. A field a type does not have is `not-for-type`.

A phone with nothing in an app shows ordinary background there, so a case needs to fill only the apps its story uses.

### Pictures

Chosen by name, never uploaded (for now). The library, from `PICTURE_IDS`: `sunset`, `pizza-drawing`, `painting-drawing`, `mountains-drawing`, `stars`, `flowers`, `bike`, `cake`, `notebook`, `ball`, `school-uniform`, `basketball`, `birthday-cake`, `drawing-sunset-sea`, `homework`, `moon`, `mountains-view`, `pizza`, `sunset-beach`, `sunset-window`, `grandpa`, `boy-bike`, `dad-picnic`, `beach-sandcastle`, `cat`, `school-gate`, `window-street-sign`, `village-aerial`, `village-street`, `mountain-town`, `alley-scooter`, `gamer-profile`, `gamer-headset`, `gamer-headset-close`, `reverse-search`, `gaming-desk`, `coins-card`, `free-skins`, `adult-hands`, `gamer-package`.

## 4. Stage 2: `s2`, the Bee Kingdom

The student sorts messages: **red flag** (land on it) or **safe** (touch it), through four worlds (`garden`, `city`, `night`, then the `boss`, which gathers all).

| Field      | Required | Notes                                                                                                                                          |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `messages` | yes\*    | The common pool: at least 6 (up to 100); the game plays the first **20**. \*Optional only if `garden`, `city` and `night` each have their own. |
| `worlds`   |          | Per-world settings: `{ world, opening?, messages? }`. A world without `messages` plays the common pool.                                        |
| `lesson`   |          | The line at the end.                                                                                                                           |

A message: `from`, `text`, `flag` (true = red flag), `why` are required. A red flag also needs `sign` (the warning sign's name, a few words); `words` (the exact words in `text` that show it, else `not-in-text`) and `marks` (up to 8 more `{ sign, words }` the truth lens shows) are optional. `realFrom` (who is really behind the account) and `hardOnly` (only in the challenging level) are optional.

**Playable pool:** after the game cuts a pool to its first 20, it must still hold at least **3 red flags and 3 safe messages that are not `hardOnly`**, or the easy level could not be played. A world's own pool needs at least 6 messages.

## 5. Stage 3: `s3`, the time machine

The student goes back a week and stops warning signs as they arrive.

| Field                   | Required | Notes                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `warnings`              | yes      | At least 2 (up to 30); the game plays the first **6**. Each: `id`, `text`, `sign`, `why`, `reply` required; `from`, `app`, `screen` (`chat`, `group`, `alerts`) optional. Without `screen`: the first is in the private chat, the second in the group, the rest in alerts.                                                                 |
| `tricky`                |          | Up to 4 used. Messages that sound alarming and are safe. Each: `id`, `text`, `why`; `from`, `app`, `screen`.                                                                                                                                                                                                                               |
| `chatName`, `groupName` |          | Names at the top of the chat and the group.                                                                                                                                                                                                                                                                                                |
| `story`                 |          | `plea` (QueenB's opening speech, in place of an `opening`), `thanks`, `afterReplay`, `alerts` (1–5), `captions` (exactly 5).                                                                                                                                                                                                               |
| `script`                |          | A written week instead of one the game arranges: exactly 3 screens (`chat`, `group`, `alerts`), each with a `day` (1 is Sunday, increasing), and `messages` (`kind` `plain` with `text`, or `warning`/`tricky` with a `ref` to an `id`). Each warning is used exactly once (a repeat is `duplicate-id`, a warning left out is `not-used`). |
| `lesson`, `hints`       |          |                                                                                                                                                                                                                                                                                                                                            |

## 6. Stage 4: `s4`, the swarm

Bubbles of help and harm drift past a friend; the student shoots honey at the harmful ones.

| Field                        | Required | Notes                                                                                                                   |
| ---------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `friend`                     | yes      | The friend's name.                                                                                                      |
| `scenario`                   | yes      | What happened to the friend.                                                                                            |
| `helpful`                    | yes      | At least 6 (up to 40); the game plays the first **10**. Each: `text` (**at most 40 characters**, the bubble) and `why`. |
| `harmful`                    | yes      | At least 4 (up to 40); the game plays the first **8**. Same shape.                                                      |
| `friendGender`               |          | `female` or `male`. Without it the game's own texts are neutral.                                                        |
| `lesson`, `opening`, `hints` |          |                                                                                                                         |

The game never fills a short stage with general content: a stage with too few actions is refused.

## 7. Problems

`problemsV5(unit)` returns a list, **every** problem at once, never throws, and empty means playable. A problem is `{ path, code, params }`:

- `path`: where, as `s1.items.3.threadId`; `''` is the unit.
- `code`: the kind (all codes are `PROBLEM_CODES_V5`). The page turns it into a message in the teacher's language; the server sends codes, not sentences.
- `params`: the details of that code (`ProblemParamsV5`).

`adviceV5(unit)` returns things a valid case can do better (same shape of `path`/`code`/`params`). `problemsOfPhoneCase`, `problemsOfBeeKingdom`, `problemsOfTimeMachine` and `problemsOfSwarm` check one stage alone, with the same `sN.` paths, for an editor of one stage.

Examples, each made by breaking `unit-minimal.json` (the test file repeats them, so they stay true):

| What is wrong                                | The problem                                                                                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No `title`                                   | `{ "path": "title", "code": "missing-text", "params": {} }`                                                                                                                  |
| Only 3 connections                           | `{ "path": "s1.connections", "code": "too-few", "params": { "min": 4, "count": 3 } }`                                                                                        |
| An app that does not exist                   | `{ "path": "s1.items.0.app", "code": "not-allowed", "params": { "allowed": ["messages", "instagram", ...] } }`                                                               |
| An email in the notes app                    | `{ "path": "s1.items.0.type", "code": "wrong-app-type", "params": { "app": "notes", "type": "email", "allowed": ["note"] } }` (and the email's missing `from` and `subject`) |
| A connection joins an item that is no clue   | `{ "path": "s1.connections.0.a", "code": "not-a-clue", "params": { "id": "note-order" } }`                                                                                   |
| A connection joins an item that is not there | `{ "path": "s1.connections.0.b", "code": "unknown-reference", "params": { "to": "items", "id": "nope" } }`                                                                   |
| Two wrong explanations instead of three      | `{ "path": "s1.connections.0.wrong", "code": "wrong-count", "params": { "expected": 3, "count": 2 } }`                                                                       |
| A red flag with no `sign`                    | `{ "path": "s2.messages.0.sign", "code": "missing-text", "params": {} }`                                                                                                     |
| Only 2 safe messages                         | `{ "path": "s2.messages", "code": "too-few-matching", "params": { "min": 3, "count": 2, "what": "safeMessages" } }`                                                          |
| `words` that are not in `text`               | `{ "path": "s2.messages.0.words", "code": "not-in-text", "params": { "of": "text" } }`                                                                                       |
| An `opening` in stage 3                      | `{ "path": "s3.opening", "code": "unknown-field", "params": {} }`                                                                                                            |
| A misspelled field                           | `{ "path": "s3.chatname", "code": "unknown-field", "params": { "suggestion": "chatName" } }`                                                                                 |
| A bubble over 40 characters                  | `{ "path": "s4.helpful.0.text", "code": "too-long", "params": { "max": 40, "length": 41 } }`                                                                                 |
| Only 2 harmful actions                       | `{ "path": "s4.harmful", "code": "too-few", "params": { "min": 4, "count": 2 } }`                                                                                            |
| `templateVersion` is not 5                   | `{ "path": "templateVersion", "code": "not-allowed", "params": { "allowed": [5] } }`                                                                                         |

## 8. Translations

A translation is the same unit with the same structure and only texts changed. `translationProblemsV5(original, translation)` says where they differ (`type`, `keys`, `length`, `value`, `repeat`). IDs, references, `app`, `type`, `picture`, `kind`, `direction`, `world`, `friendGender`, dates and times are **not texts** and must stay identical; lists keep their length; two identical source texts must translate identically.

## 9. The API

**Today** (what the server does now; all under `/api`, with the session cookie):

| Endpoint                   | Who              | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /units?lang=he`       | anyone signed in | The units the player may see, as `UnitView` (`unit`, `mine`, `assignment?`).                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `GET /units/:unitId?lang=` | anyone signed in | One unit, with the stage data of units that have it beside their template (`phoneCase`, `beeKingdom`, `timeMachine`, `swarm`).                                                                                                                                                                                                                                                                                                                                                                                                       |
| `POST /units`              | teacher          | Saves a unit. Body `{ "unit": { ... } }`. **Takes the version 4 template**, not version 5 (`CreateUnitRequest`). Site fields are ignored, unknown fields dropped. Answers `201` with `Location` and `{ unit: UnitView }`, or `422` with `{ "error": { "code": "invalid_unit", "message": "...", "details": [ ...problems ] } }`. A non-teacher gets `403 teacher_required`.                                                                                                                                                          |
| `POST /units/validate`     | teacher          | Checks a **version 5 draft** and saves nothing. Body `{ "unit": { ... } }` (`ValidateUnitRequest`). Always `200` `{ ok, problems, advice }` (`ValidateUnitResponse`), also when the draft is not valid; `advice` is only given when `problems` is empty. `id`, `n`, `demo`, `mine` and `rich` are not the author's: each is a problem (`unknown-field`, at its name). No `unit` in the body is `400`; a non-teacher is `403 teacher_required`; a body over **512 kB** is `413 payload_too_large` (the rest of the API keeps 100 kB). |

Every error is `{ "error": { "code", "message", "details"? } }` (`ErrorBody`); the codes are in `ErrorCode`.

**Isolated v5 demo only.** These teacher routes run in memory. Restarting the demo server clears drafts. Production still uses the v4 routes above.

| Demo endpoint                | What                                                                                                                                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /units` with version 5 | The same endpoint accepting `templateVersion: 5`, with the same `422 invalid_unit` and v5 problems in `details`. Returns 201 with the saved view, including the ID and revision.                                                               |
| `PUT /units/:unitId`         | Owner only, drafts only. Send `{ unit, revision }` with the last loaded revision. Return a fresh revision on success. Inaccessible units return 404 `unit_not_found`, published units 409 `unit_published` and stale edits 409 `unit_changed`. |

### 9a. `POST /units/generate` (demo only)

A teacher gives a topic, an age group and a language and receives a complete draft. The draft is **not saved**: the page shows it for review and editing, then saves it with `POST /units` (and edits with `PUT /units/:unitId`) exactly like a draft the teacher wrote. In this step the writer is a deterministic mock provider, so the draft is valid but a plain template with the topic put in. A real provider (step 10b) changes no part of this contract.

Request (`GenerateUnitRequest`, all in `@beesafe/shared`; other fields are `400 invalid_request`):

| Field          | Required | Rule                                                                             |
| -------------- | -------- | -------------------------------------------------------------------------------- |
| `topic`        | yes      | 3 to 200 characters. Any topic about being safe and kind online.                 |
| `ageGroup`     | yes      | `10-12`, `13-15` or `16-18` (`GENERATION_AGE_GROUPS`).                           |
| `lang`         | yes      | `he` or `ar` (`GENERATION_LANGS`). Another language is a translation (step 10c). |
| `instructions` |          | Up to 1000 characters: wishes for the story. They never change the format.       |
| `objectives`   |          | Up to 5 texts of up to 200 characters: what students should be able to do.       |

No text may hold a web address, an e-mail address, a `@name`, or a run of more than 8 digits (a phone or an ID, also in Arabic-Indic digits): it reaches the provider, and comes back in the story. Do not send student names or any record. The check cannot know a real person's name: the teacher reviews every draft.

Response `200` (`GenerateUnitResponse`): `{ draft, advice, attempts, provider }`. `draft` is a whole version 5 unit that `checkDraftV5` accepts, without `id`, `n`, `demo`, `mine` or `rich`, in the language asked for, with QueenB's openings and hints. `advice` is `adviceV5(draft)`. `attempts` is how many times the provider was asked (1 to 3), `provider` is its name (`mock`), and `usage` is what all the attempts used: `{ inputTokens, outputTokens, estimated }` (`estimated` is true until a real provider reports its own count).

Errors (`ErrorBody`):

| Status  | `code`                                 | When                                                                                                                                                                                                                   |
| ------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400     | `invalid_request`                      | The request breaks a rule above. `details` lists the fields.                                                                                                                                                           |
| 401/403 | `session_required`, `teacher_required` | Not signed in, or a student.                                                                                                                                                                                           |
| 429     | `generation_rate_limited`              | Ten drafts an hour per teacher, one at a time per teacher, four at once on the server. `details`: `{ reason: 'hourly_limit' \| 'one_at_a_time' \| 'busy', retryAfterSeconds }`.                                        |
| 502     | `generation_failed`                    | After three attempts there is still no valid draft. `details`: `{ attempts, reason: 'malformed' \| 'invalid' \| 'policy' \| 'provider', problems, policy }` (codes and places, never texts). **No draft is returned.** |
| 504     | `generation_timeout`                   | The generation deadline expired (45 seconds per attempt, 90 seconds total). Try again.                                                                                                                                 |

Page behaviour: disable the button while a request is pending (generation takes seconds with a real provider). On 502 and 504 keep the teacher's input and offer to try again. Never save the draft without the teacher pressing Save. Show `advice` as hints, as the editor does for a draft the teacher wrote.

**Proposed routes.** These are not available yet.

| Proposed endpoint                  | What                                                                                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /units/:unitId/translations` | Owner only. Check the draft and compare it with the original using `translationProblemsV5`. Check the original revision and, for edits, the translation revision. |

**Demo editor.** Use the isolated v5 environment for saving and owner preview. Production continues to serve v4. The editor should use `checkDraftV5` or the validation endpoint. Keep the revision outside the unit JSON. Disable Save during a pending request. On `409 unit_changed`, preserve the local edits and offer to reload before trying again. Never automatically overwrite the newer draft. See the [demo plan](phone-catalog.md#12-demo-plan).

## 10. What a page can rely on

- A unit that `problemsV5` accepts plays in all four games, with no code changes, in any of the three languages.
- Nothing in the unit is the name of a character, a unit, or a special case: the games decide only from the data above.
- A text longer than its limit, a list shorter than its minimum, or a field the template does not have is always an error, never silently cut or ignored. The one place the game uses fewer than a list holds is stated above (the first 20, 6, 10 and 8).
- The page does not write `id`, `n`, `demo` or `mine`.

### Connecting a model in the v5 demo

The demo defaults to the deterministic mock. To bind a server-side SDK, pass `generation: { provider: new ModelProvider(model, send), moderator }` to `createV5DemoContainer`. The server owns the SDK credentials and model choice. The browser sends neither. Implement `ModelTransport` in `backend/src/generation/model-provider.ts` with the SDK's JSON output mode, abort signal, maximum output tokens, completion status and actual token counts. A failed or truncated response cannot become a draft. The generation service requires a moderator for this adapter and still validates the resulting JSON.

No vendor, credential or billing integration ships with this skeleton. Before enabling a paid provider, set a spending limit, evaluate both languages and review moderation. Keep the teacher's explicit save step.
