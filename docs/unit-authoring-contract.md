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

A field the template does not have is an error (`unknown-field`), usually a misspelled name, and the problem says the closest real name.

Every text is at most **1000 characters**. An ID is a short English name (letters, digits, dashes), at most 40.

### QueenB's lines (every stage, optional)

`opening` (the line at the top of the stage's start screen) and `hints` (up to 20; she gives them one after another). Without them the game uses general lines in the unit's language. **Stage 3 takes `hints` only**: it opens with `story.plea`, and an `s3.opening` is refused (`unknown-field`) because the game would ignore it.

## 3. Stage 1: `s1`, the phone case

A story told by a phone. The student opens apps, collects **clues**, and joins two clues into a **connection** by choosing the right explanation.

| Field              | Required | Notes                                                                                                                                                                                              |
| ------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brief`            | yes      | `{ title, from, text }` required; `tag` and `steps` (1–6 texts) optional.                                                                                                                          |
| `items`            | yes      | Everything on the phone (up to 300). See below.                                                                                                                                                    |
| `connections`      | yes      | 4 to 6. Each: `id`, `a`, `b` (two clue IDs), `answer`, `wrong` (**exactly 3**), optional `question`.                                                                                               |
| `lesson`           | yes      | The line at the end.                                                                                                                                                                               |
| `threads`          |          | The chats (up to 20): `id`, `name`, `kind` (`private` or `group`), optional `initial`, `picture`, `status`, `unread`, `lastText`, `lastTime`. Needed only if there are `message` or `draft` items. |
| `notebooks`        |          | Up to 20: `id`, `name`, `preview`.                                                                                                                                                                 |
| `phone`            |          | The phone around the case (clock, today, home, app names and badges, weekdays and months). Without it the catalog's defaults.                                                                      |
| `endTitle`         |          | The headline when the case is solved.                                                                                                                                                              |
| `fallbackHints`    |          | `{ otherPair, noPair }`, the guidance when two clues do not go together.                                                                                                                           |
| `opening`, `hints` |          | QueenB's lines.                                                                                                                                                                                    |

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
| `calendar`     | `event`               | `text`, `isoDate`                                  | `time`                                                                                                                            |
| `settings`     | `setting`             | `text`, `section`                                  | `detail`, `isOn`                                                                                                                  |

`direction` is `incoming`, `outgoing` or `missed`. A date is written `14.03`, a time `18:05`, and an `isoDate` `2026-03-14`. A field a type does not have is `not-for-type`.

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

These routes use the session cookie and live under `/api`. Unit responses use `UnitViewV5`, with the complete four-stage document in `unit`.

| Endpoint                      | Who              | Behavior                                                                                                                                                                                 |
| ----------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /units?lang=he`          | Signed-in player | Lists the units visible to that player.                                                                                                                                                  |
| `GET /units/:unitId?lang=he`  | Signed-in player | Returns one visible unit and its metadata.                                                                                                                                               |
| `POST /units`                 | Teacher          | Accepts `{ unit }` and returns `201` with `Location` and the saved draft, including the ID and revision. Invalid drafts return `422 invalid_unit` with validation problems in `details`. |
| `POST /units/validate`        | Teacher          | Accepts `{ unit }` and returns `200` with `ok`, `problems` and, for a valid draft, `advice`. Missing `unit` returns `400`.                                                               |
| `PUT /units/:unitId`          | Draft owner      | Accepts `{ unit, revision }` and returns the updated draft with a fresh revision. Stale revisions return `409 unit_changed`.                                                             |
| `POST /units/:unitId/publish` | Draft owner      | Accepts `{ revision }` and returns the published, read-only unit, which the owner can assign to classes.                                                                                 |

Inaccessible units return `404 unit_not_found`. Editing a published unit returns `409 unit_published`. Draft request bodies over 512 kB return `413 payload_too_large`. Errors use the `ErrorBody` fields `code`, `message` and optional `details`.

### 9a. `POST /units/generate`

A teacher gives a topic, an age group and a language and receives a complete draft. The page shows it for review and editing, then saves it with `POST /units` (and edits with `PUT /units/:unitId`) exactly like a draft the teacher wrote. The default mock returns a template filled with the topic. When configured, OpenAI writes the draft under the same contract.

Request (`GenerateUnitRequest`, all in `@beesafe/shared`; other fields are `400 invalid_request`):

| Field          | Required | Rule                                                                                   |
| -------------- | -------- | -------------------------------------------------------------------------------------- |
| `topic`        | yes      | 3 to 100 characters, one phrase. Any topic about being safe and kind online.           |
| `ageGroup`     | yes      | `10-12`, `13-15` or `16-18` (`GENERATION_AGE_GROUPS`).                                 |
| `lang`         | yes      | `he`, `ar` or `en` (`GENERATION_LANGS`).                                               |
| `instructions` |          | Up to 600 characters, a paragraph: wishes for the story. They never change the format. |
| `objectives`   |          | Up to 5 texts of up to 200 characters: what students should be able to do.             |

No text may hold a web address, an e-mail address, a `@name`, or a run of more than 8 digits (a phone or an ID, also in Arabic-Indic digits): it reaches the provider, and comes back in the story. Do not send student names or any record. The check cannot know a real person's name: the teacher reviews every draft.

Response `200` (`GenerateUnitResponse`): `{ draft, advice, attempts, provider }`. `draft` is a whole version 5 unit that `checkDraftV5` accepts, without `id`, `n`, `demo` or `mine`, in the language asked for, with QueenB's openings and hints. `advice` is `adviceV5(draft)`. `attempts` is how many times the provider was asked (1 to 3), `provider` is its name (`mock`), and `usage` is what all the attempts used: `{ inputTokens, outputTokens, estimated }` (`estimated` is true until a real provider reports its own count).

A generated draft must pass more than `checkDraftV5`. The server's generation rules (`backend/src/generation/policy.ts`) also refuse the wrong language, a web or e-mail address and a long number, and they need what the template leaves optional for the ready units: `s3.chatName`, `s3.groupName`, `from`, `app` and `screen` on every stage 3 warning and tricky message, an `opening` in stages 1, 2 and 4, and at least one hint in every stage. Without them the game falls back to defaults that do not fit the story. The prompt asks for 3 to 5 hints, but one is enough to pass: a short list is not worth a paid retry. Each opening is also checked for the language on its own, and each stage's hints together as one text, so a hint that is only an app name such as Instagram passes. A missing one is the policy code `missing-field` with its path, and it goes back to the model for another attempt.

Errors (`ErrorBody`):

| Status  | `code`                                 | When                                                                                                                                                                            |
| ------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400     | `invalid_request`                      | The request breaks a rule above. `details` lists the fields.                                                                                                                    |
| 401/403 | `session_required`, `teacher_required` | Not signed in, or a student.                                                                                                                                                    |
| 429     | `generation_rate_limited`              | Ten drafts an hour per teacher, one at a time per teacher, four at once on the server. `details`: `{ reason: 'hourly_limit' \| 'one_at_a_time' \| 'busy', retryAfterSeconds }`. |
| 502     | `generation_failed`                    | Generation ended without a valid, moderated draft. `details` includes the reason, attempts, token usage and any validation or policy codes. **No draft is returned.**           |
| 504     | `generation_timeout`                   | The generation deadline expired (150 seconds per attempt, 240 seconds total). An attempt that times out is not retried. Try again.                                              |

Page behaviour: disable the button while a request is pending (generation takes seconds with a real provider). On 502 and 504 keep the teacher's input and offer to try again. Never save the draft without the teacher pressing Save. Show `advice` as hints, as the editor does for a draft the teacher wrote.

**Proposed routes.** These are not available yet.

| Proposed endpoint                  | What                                                                                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /units/:unitId/translations` | Owner only. Check the draft and compare it with the original using `translationProblemsV5`. Check the original revision and, for edits, the translation revision. |

Use `checkDraftV5` or the validation endpoint in the editor. Keep the revision outside the unit JSON. Disable Save during a pending request. On `409 unit_changed`, preserve the local edits and offer to reload before trying again.

## 10. What a page can rely on

- A unit that `problemsV5` accepts plays in all four games, with no code changes, in any of the three languages.
- Nothing in the unit is the name of a character, a unit, or a special case: the games decide only from the data above.
- A text longer than its limit, a list shorter than its minimum, or a field the template does not have is always an error, never silently cut or ignored. The one place the game uses fewer than a list holds is stated above (the first 20, 6, 10 and 8).
- The page does not write `id`, `n`, `demo` or `mine`.

### Connecting a generation model

Generation defaults to the deterministic mock. The OpenAI transport uses the Responses API in JSON mode and defaults to low reasoning effort for `gpt-6.1-terra`. Set `GENERATION_REASONING_EFFORT` to override that default or to choose an effort for another model. If the setting is omitted for another model, OpenAI uses that model's default. Choose a model and effort that OpenAI lists as compatible.

An unrecognized reasoning effort such as `Low` makes the generation endpoint return `503 generation_unavailable` with reason `invalid_reasoning_effort`. The rest of the server stays available.

The server checks the JSON against the shared v5 contract and sends the draft to `omni-moderation-latest` before returning it for teacher review. If moderation fails to return a usable result, the request ends without exposing the draft or generating a replacement. A moderation flag can still trigger a rewrite and a fresh review.

OpenAI client errors such as a rejected key, an unavailable model or a rate or spend limit end the request without another immediate call. The server returns `502 generation_failed` with the upstream HTTP status in `details.providerStatus`. Use the OpenAI project's settings to check the model, key and limits before trying again. The response excludes the vendor's error body.

To try OpenAI locally, run these commands in PowerShell from the repository root. Replace the model name if your API project uses another OpenAI model that supports Responses API JSON mode.

```powershell
$env:GENERATION_PROVIDER = 'openai'
$env:GENERATION_MODEL = 'gpt-6.1-terra'
$env:GENERATION_MODERATOR = 'openai-omni'
$env:GENERATION_REASONING_EFFORT = 'low'
$env:GENERATION_API_KEY = Read-Host 'OpenAI API key' -MaskInput
npm run dev:login:backend:empty
```

In a separate terminal run `npm run dev:frontend`. Sign in as the fictional teacher `000000001` with password `beesafe-local` at <http://localhost:5173/teacher/create-unit>. Generate a draft using a fictional topic, review all four stages, save and preview. Repeat in Hebrew and Arabic. English drafts can be generated through the API and the evaluation, but the teacher pages and the games do not have an English interface yet.

After the first live drafts, run the 18-case evaluation (6 topics in Hebrew, Arabic and English) in the PowerShell session with the generation settings. It makes paid generation calls and writes the report, drafts and human rating sheet under `backend/eval-runs/openai`.

```powershell
npm run eval:generation -w @beesafe/backend -- --provider openai --input-price 1 --output-price 5
```

Use your model's prices per million tokens. The evaluation counts attempts that hit the output cap and estimates cost from the reported or estimated usage of successful and failed requests. Check actual spending in the OpenAI project. Review both languages and moderation results before enabling the provider in Render. Set the same generation settings on the Render backend and enter the key as a secret.
