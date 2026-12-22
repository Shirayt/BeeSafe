# One phone investigation for every unit

The cutover entries below are historical. The one-time tools and baselines can be checked out at the pinned [cutover commit](https://github.com/Shirayt/BeeSafe/tree/95286be00d0001441c1a7b6edb6df1bfe80e5b8b). Use the approved database backup for any recovery, and reconcile writes made after the backup before restoring it.

Every unit plays the same phone game: the student explores the phone, collects clues onto the board, and connects two clues by choosing the right explanation. A unit supplies only its content, as a validated phone case in `s1`. Adding a new topic is a content operation, with no code change.

The game owns navigation, collecting, the board, checking answers, scoring and the win rule. The catalog below says what content each app accepts. The game, the validator, the teacher editor and the AI prompt all read the same catalog (one file in `shared/`), so anything not listed here cannot be generated.

```mermaid
flowchart TD
    A[Teacher or AI] --> B[Shared app catalog]
    B --> C[Phone case in s1]
    C --> D[Validation]
    D --> E[Database]
    E --> F[One phone investigation game]
    F --> G[Explore apps]
    G --> H[Collect clues]
    H --> I[Connect two clues]
    I --> J[Choose the explanation]
    J --> K[Three connections]
    K --> L[Lesson and XP]
```

## 1. The phone stays as it is

The phone keeps its current design: the same 12 apps, the same layout and the same screens. Every app has an internal ID, which never changes, and a display name, which the story sets. Existing display names stay for now.

All 12 apps are always visible. Apps a case does not use show reusable, neutral background content.

## 2. What a case contains

| Part          | What it is                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------- |
| `brief`       | The opening: the case title, and the message that opens it (who sends it, and what it says) |
| `threads`     | The chats used by messages: `id`, `name`, private or group                                  |
| `items`       | Everything shown in the phone (section 4)                                                   |
| `connections` | The true links between two clues (section 5)                                                |
| `lesson`      | The closing sentences: what was learned, and the way out                                    |

The mission's steps and numbers on the opening screen come from the game, not from the case.

## 3. The catalog

Every item has an exact destination: one app, and one type that app accepts. The teacher editor groups the apps into friendlier categories.

| App ID         | Today's name | Accepted types                                 | Editor category | Status                                          |
| -------------- | ------------ | ---------------------------------------------- | --------------- | ----------------------------------------------- |
| `messages`     | הודעות       | `message` (private or group), `draft`          | Messages        | exists                                          |
| `instagram`    | אינסטגרם     | `post`, `profile`, `comment`, `story`          | Social          | posts exist; profile, comment and story are new |
| `pixo`         | פיקסו        | `profile`, `notification` (gifts, game alerts) | Game            | exists                                          |
| `gallery`      | גלריה        | `photo`, `screenshot`                          | Photos          | shown, not collectible yet; screenshot is new   |
| `notes`        | פתקים        | `note`                                         | Notes           | exists                                          |
| `mail`         | דואר         | `email`                                        | Notifications   | exists                                          |
| `calls`        | שיחות        | `call` (incoming, outgoing, missed)            | Notifications   | exists                                          |
| `browser`      | דפדפן        | `search`, `result`                             | Browser         | shown, not collectible yet; result is new       |
| `image-search` | חיפוש תמונה  | `match`                                        | Browser         | only for Dani's photo today                     |
| `screen-time`  | זמן מסך      | `usage`                                        | Notifications   | only the chart today                            |
| `calendar`     | לוח שנה      | `event` (never a clue)                         | none            | exists                                          |
| `settings`     | הגדרות       | `setting` (never a clue)                       | none            | exists                                          |

Most good connections pair **where information leaked** (Instagram, Pixo, Gallery, Notes) with **where someone used it** (Messages, Mail, Calls). Browser, Image search and Screen time show the truth or a habit.

## 4. Items

Every item has the same shared fields, and a few types add their own.

Shared fields:

| Field          | What it is                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------ |
| `id`           | Short English name, unique in the case, never changed or reused. Saved boards depend on it |
| `app`, `type`  | Its destination, from the catalog                                                          |
| `from`         | Who it is from, when that matters                                                          |
| `text`         | What the phone shows                                                                       |
| `picture`      | Optional, from the picture library                                                         |
| `date`, `time` | As the phone writes them: `14.03`, `18:05`                                                 |
| `clue`         | `true` if it can be collected and used in a connection                                     |

Fields of their own:

| Type                  | Extra fields                                                                   |
| --------------------- | ------------------------------------------------------------------------------ |
| `message`, `draft`    | `threadId`: the chat it belongs to                                             |
| `photo`, `screenshot` | `location`, `sharedWith`                                                       |
| `call`                | `direction`: incoming, outgoing or missed                                      |
| `email`               | `subject`                                                                      |
| `post`                | `likes`                                                                        |
| `comment`             | `postId`: the post it is under. A comment is its own item, so it can be a clue |
| `match`               | `of`: the id of the photo that was checked, `site`                             |
| `usage`               | `dailyAverage`, `hours` (24 numbers)                                           |

Messages point to the case's `threads`, and comments point to their post.

Example: two items in different apps that a connection can link.

```json
{
  "id": "school-message",
  "app": "messages",
  "type": "message",
  "threadId": "new-friend",
  "from": "Daniel",
  "text": "How was school today at Cedar High?",
  "time": "18:05",
  "clue": true
}
```

```json
{
  "id": "school-photo",
  "app": "gallery",
  "type": "photo",
  "picture": "school-uniform",
  "location": "Cedar High",
  "clue": true
}
```

## 5. Connections

A connection has its own `id` (stable, like an item's), two clue ids (`a`, `b`), one right explanation and three wrong ones. The game shuffles the four.

| Rule                               | Value           |
| ---------------------------------- | --------------- |
| Apps with clues in a case          | 3–4 recommended |
| Connections in a case              | 4–6             |
| Connections needed to win          | 3               |
| Right explanations                 | 1               |
| Wrong explanations                 | 3               |
| Two clues in the same app          | allowed         |
| Two clues in different apps        | allowed         |
| A clue in more than one connection | allowed         |
| A pair repeated (in either order)  | not allowed     |

**The student must need both clues to understand the connection.** If one clue is enough, it is not a connection. This is what makes it an investigation.

Writing the explanations:

- The right one says what the two clues show together, and says "maybe" where the story does not prove it.
- The wrong ones are believable, about the same length as the right one, and never blame the owner.
- A connection may have a guiding question for QueenB.

## 6. How different topics use it

| Topic             | Example connection                                        |
| ----------------- | --------------------------------------------------------- |
| A stranger online | Pixo gift ↔ message applying pressure                     |
| Bullying          | Group chat insult ↔ private diary note                    |
| Oversharing       | Gallery photo location ↔ a stranger's message             |
| Too much screen   | Screen-time report ↔ late-night messages                  |
| Phishing          | Suspicious email ↔ the official result in the browser     |
| Fake identity     | Profile picture ↔ image search match                      |
| Gaming scams      | Pixo reward notification ↔ a request for payment          |
| Misinformation    | Viral Instagram post ↔ the original source in the browser |

All of them use the same game.

## 7. Content rules

The audience is children and teens, about 10 to 18. The teacher picks an age group (10–12, 13–15 or 16–18) and the AI writes for it.

1. Hint at danger and do not describe it. Nothing sexual or violent, no real people.
2. The owner is never at fault.
3. Harm can come from people the owner knows, not only from strangers. CLAUDE.md asks the content to stress that about 55–60% of online harm comes from people the child knows.
4. The lesson at the end gives a way out: stop, save the evidence, tell an adult you trust.
5. All text is in the unit's language. IDs stay in English and are not translated.

## 8. Pictures

The AI cannot upload images. A picture comes from a fixed library: the game's drawings and approved photos, each with a short description for screen readers. A case can also have no picture.

## 9. Writing and publishing a case

1. Choose apps from the catalog and add items, whether the draft comes from a teacher, a ready-made unit or the AI.
2. Mark the clues and connect them.
3. Validate the whole case before it can be published or assigned. The validator rejects:
   - a missing brief or lesson
   - an app or type that is not in the catalog, or a type in the wrong app
   - a duplicate id, among items or among connections
   - a reference to an id that does not exist (connections, `threadId`, `postId`, `of`)
   - a clue the student cannot reach: in an app a case cannot open, in a chat that is not listed, under a post that is not shown, or a match for a photo that is not in the case
   - a connection whose items are not clues
   - a pair repeated in either order, or repeated answer options
   - fewer than 4 or more than 6 connections
4. Preview the case in the real game. The teacher checks what the validator cannot: that each right explanation follows from the two clues the student sees, and that the wrong ones are believable.

## 10. What changes in the game

The look does not change. Behind it:

- The screens read their content from the unit instead of from Noa's story in the code.
- Gallery photos and Browser searches become collectible. The screens already wrap them for collecting, but they are not in the item list.
- Image search works for any photo in the case (`of`), not only Dani's.
- Stage 1 opens this game for every unit. It no longer chooses a game by `rich` or by the `feed` unit's ID.

## 11. Moving the existing units

**Production scope is limited to the four approved units in Supabase.** Keep their existing IDs and both translations (Hebrew and Arabic). This gives eight complete v5 documents across four units.

| Unit ID    | Hebrew title  |
| ---------- | ------------- |
| `stranger` | הזר הנחמד מדי |
| `bully`    | מילים שפוגעות |
| `share`    | מה אני משתפת  |
| `feed`     | הפיד ואני     |

`missing-package` is a development and test fixture only. Exclude it from v5 assembly, database sync to Supabase, migration and release acceptance. References below record tests of the shared engines.

- The template moves to version 5, with a migration step. Complete v5 units are stored in the same `unit_translations.content` documents.
- **Noa (stranger):** her story and connections move from the frontend code into the unit's `s1`, in Hebrew and Arabic.
- **bully and share:** their six clues become items, and someone writes their connections. Old clues have no connections, so this cannot be converted automatically.
- **Noy (feed):** her fix-the-feed game becomes an investigation using posts, screen time, notes and messages. This is a gameplay change to review.
- **Translations:** item and connection ids, app IDs, types and references stay exactly as the original. Only texts change.
- **Saved boards:** old boards use card IDs built from list positions. Migrate Noa’s unfinished boards offline and review exceptions before switching. Preserve XP.
- The backend, frontend and database content switch to v5 together.

### Removing `rich`

Decided: `rich` is removed completely, and every unit, Noa's included, is fully data in the v5 template. Keeping it would keep the exception this plan removes.

Today `rich` decides all of this for Noa's unit:

| Where                                                                                                                                                                   | What `rich` does now                                                          | In v5                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Stage 1                                                                                                                                                                 | Opens the investigation                                                       | Every unit opens it                                                                                    |
| Stage 2 ([kingdom-messages.ts](../frontend/src/pages/stage/bee-kingdom/kingdom-messages.ts))                                                                            | Plays a message pool and an opening line per world, from the frontend content | **Done (step 6b):** optional per-world pools and openings in `s2`                                      |
| Stage 3 ([levels.ts](../frontend/src/pages/stage/time-machine/levels.ts))                                                                                               | Plays a scripted week of three screens, from the frontend content             | Optional scripted screens in `s3`                                                                      |
| Stage 4 ([squad.ts](../frontend/src/pages/stage/swarm/squad.ts))                                                                                                        | Uses texts written for a girl friend, and the content's lesson                | The unit's `s4.lesson`, and instructions chosen by the friend's grammatical gender (`s4.friendGender`) |
| QueenB ([QueenBLines.tsx](../frontend/src/pages/stage/kit/QueenBLines.tsx), [answers.ts](../frontend/src/queenb/buddy/answers.ts))                                      | Uses openings and hints written about Noa's story                             | The unit's own hints in each stage; an opening line per stage in the unit                              |
| The map ([UnitCard.tsx](../frontend/src/pages/map/UnitCard.tsx))                                                                                                        | Shows the card without a colour tint, with a sample "assigned" line           | Decided by `demo` or the assignment, not by `rich`                                                     |
| Teacher copy ([create-unit.ts](https://github.com/Shirayt/BeeSafe/blob/440aa9583c536f244e62feeb2b8fde1d28e7c90c/frontend/src/pages/teacher/create-unit/create-unit.ts)) | Refuses to copy a rich unit                                                   | Any unit can be copied                                                                                 |

Each stage has required content and optional capabilities. When an optional capability is left out, the game uses its default, so a short unit (by a teacher or the AI) stays simple:

| Stage                  | Required                                | Optional                                                        |
| ---------------------- | --------------------------------------- | --------------------------------------------------------------- |
| 1, Phone investigation | Brief, apps, clues, connections, lesson | Image search, hints                                             |
| 2, Bee Kingdom         | A message pool                          | A pool and an opening line per world                            |
| 3, Time Machine        | Warnings and replies                    | Scripted screens: ordered conversations over the days of a week |
| 4, Swarm               | Friend, scenario, actions               | Its own closing lesson; the friend's grammatical gender         |

`s4.friendGender` is `female` or `male`. Hebrew and Arabic address a girl and a boy differently, so the game picks the instructions written for that gender, in the student's language. Without it, the game uses texts written to fit either.

Noa's stages 2 and 3 use the optional parts. Their content moves from the frontend into her unit, in Hebrew and Arabic.

Work can go stage by stage, but every unit must satisfy the full v5 template before v5 is switched on in production.

### What converting Noa's investigation changed in the template (step 3)

Noa's phone has more than the first catalog described. Nothing was dropped to make it fit: the template grew instead, and each addition is optional, so a short unit by a teacher or the AI stays simple.

| Found in Noa's phone                                                                                      | Added to the template (all optional)                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A calendar with events, and settings with switches                                                        | `calendar` accepts `event` and `settings` accepts `setting`. Both are ordinary life: they cannot be clues (`not-collectible`), so "background only" became "never collected". The editor still does not offer them |
| Highlights of stories on Instagram                                                                        | `story` (in `instagram`), grouped by its `highlight` label. The cover is the first story                                                                                                                           |
| Profiles with a title, bio, counters and "about"                                                          | `profile` fields `title`, `bio`, `about`, `latest`, `status`, `daysOnApp`, `friends`, `followers`, `following`, `postCount`, `mine`. The clue of a profile is its picture                                          |
| Chats with a picture, colour, status and unread count; messages Noa wrote; day labels such as "yesterday" | `threads` fields `initial`, `color`, `picture`, `status`, `unread`, `lastText`, `lastTime`. `message` fields `mine` and `dayLabel`. In a private chat `from` is the chat itself, in a group it is required         |
| Notebooks in Notes                                                                                        | `s1.notebooks` and `notebookId` on a note                                                                                                                                                                          |
| Calls shown with the person's picture                                                                     | `call.threadId`                                                                                                                                                                                                    |
| A line under a post or a notification                                                                     | the shared field `detail`                                                                                                                                                                                          |
| Which of her photos the image search offers, and what a match says                                        | `photo.searchable`, `match.source`, `match.headline`                                                                                                                                                               |
| A screen time report with a change, night hours and most used app                                         | `usage` fields `change`, `nightHours`, `mostUsed`. `hours` is relative use, not minutes                                                                                                                            |
| The phone around the case: clock, home screen, app names and badges, names of weekdays and months         | `s1.phone`                                                                                                                                                                                                         |
| The opening's label and steps, the end's headline, QueenB's two general hints                             | `brief.tag`, `brief.steps`, `s1.endTitle`, `s1.fallbackHints`                                                                                                                                                      |

Items are listed in the order of the story. The mail is oldest first and the game shows it newest first, as before.

**Not kept:** the colour of each app in `apps`, which no screen reads (the icons take their colour from the game).

**Moved, not lost:** the description a screen reader reads for each picture was in the story. It is now in `picture-alts.<lang>.json`, by the library picture's ID, for the game to read from the locales at the cutover. The IDs a clue had on a saved board are in `saved-board-ids.json`, so boards can be moved, or dropped.

Run `node backend/scripts/convert-stranger-v5.ts` to write the converted case again. The case files are in `backend/content/<lang>/phone-cases/stranger.json` (the picture descriptions in `frontend/src/content/phone-view/picture-alts.<lang>.json`, the saved-board ids in `frontend/src/content/stranger-v5/`), and `backend/test/content/stranger-v5.test.ts` checks that every text of the old story is in them, in both languages.

### How the game reads a case (step 4)

**The screens do not read v5 directly: `buildPhoneView` (`frontend/src/content/phone-view/`) does, once.** v5 is flat on purpose, for the validator, the editor and the AI: items with ids, and the connections between them. The screens want it grouped by what they show (a chat's days, a profile's counters, an app's rows). The presentation layer does that grouping, and nothing else does.

```text
validated v5 JSON  ->  PhoneCase  ->  buildPhoneView  ->  phone screens, evidence board, image search, hints
```

This replaced an earlier plan to delete the adapter. A permanent layer between stored content and screens is ordinary architecture; what was wrong with the adapter was what it knew, not that it existed. Its rules:

- v5 is the only input. It knows no story, no name, no unit ID, and imports no legacy file.
- Evidence is known by the item's `id`, the same in every language. No position-based ids.
- It never throws on a valid case. A field the case leaves out gets a plain default, and a section it has nothing for (Instagram, screen time, a calendar, the owner's own profile) is left out of the view and its screen shows an empty app. The apps on the home screen are the phone's own, or the ones the case has something in.
- Words that stand in for the case's own (an app's name, QueenB's two general hints, the end's title) come from `phone-view/defaults.ts`, per language. They are not Hebrew by accident.
- Every item of the catalog is shown, and a clue is collectible where it is shown. `screenshot` shows in the gallery as a photo, and `result` in the browser's history with its site.
- A note with no notebook is in the notes app's own notebook.

**Tests that hold this:** `phone-view/build-phone-view.test.ts` and `phone-investigation/generic-case.test.tsx` run two cases that are not Noa's (the least a case can be, and another story) through the builder and the real screens.

**Still temporary, and removed when production switches to v5:** `content/stranger-v5/legacy/` (the old story and its types and ids), `stranger-v5/parity.test.ts`, and the converter with its test. They only prove that moving Noa's story lost nothing, and they build `saved-board-ids.json`.

### Saved boards at the cutover (step 4)

A saved case board (`stage_state`, key `case`) holds card ids, and v5 changed them (`msgs/dani/2/1` became `school-msg`). The game's `readBoard` drops a card it does not know, so without a migration every saved board would open empty.

`node backend/scripts/migrate-saved-boards.ts <data.json> <out.json> [report.json] [unit-id]` moves them, **offline**: nothing in `backend/src` imports it, and it is run once, by a person, at the cutover.

- It rewrites only the `case` rows of one unit. XP (`stage_scores`), the Bee Kingdom's `worlds` row, players and their wardrobe, and other units' boards are copied as they are.
- A card or link it can map is kept, in order, and a link found stays found. One it cannot map is dropped and listed in the report, with the player, for a person to look at. It never invents an id.
- A value that is not a readable board is left exactly as it is, and listed.
- Running it again changes nothing.
- Language needs no migration: progress is saved by unit, and a clue has the same id in Hebrew and in Arabic (a test checks it).

`backend/test/content/migrate-saved-boards.test.ts` covers all 18 mappings, solved, partly done and unfinished boards (read by the game's own `readBoard`, in both languages), malformed values, and a whole database snapshot. Before the cutover, take a copy of `stage_state`, run it on the copy, read the report and follow section 19. Never import the output wholesale. The converter can drop cards and links.

### The second investigation: "The missing package" (step 5)

A case that is not Noa's, written only as JSON (`frontend/src/content/missing-package/he.s1.json` and `ar.s1.json`): a student orders shoes, then gets a fake "delivery fee" by message and mail. Five links, in five apps (mail, browser, gallery, messages, notes), with the calendar as ordinary life, two distractors, and no Instagram, Pixo, profile or screen time.

| Clue                         | Clue                        | What the student works out                   |
| ---------------------------- | --------------------------- | -------------------------------------------- |
| Delivery email               | Order screenshot            | The order numbers differ                     |
| Payment request (message)    | Official browser result     | The website addresses differ                 |
| Urgent message               | Delivery confirmation email | The package has already arrived              |
| Fee email                    | Official support page       | The shop never asks for payment in a message |
| Note about feeling pressured | Message to a parent         | She recognises the danger and asks for help  |

**Acceptance, met:** no frontend source changed for it. The case is valid v5 in both languages with no problems; `translationProblemsV5` finds no difference between them; and `second-case.test.tsx` plays it from the brief to the end through the real stage 1 page (collecting the ten clues, a wrong answer refused, three right links, 140 XP saved, the case's own ending). `missing-package.test.ts` checks the case itself.

#### What it showed

- The template and the builder held. The one thing it needed that Noa's case never used is a note with no notebook, and that had been dropped silently. It is fixed, and tested.
- The validator's advice found that the wrong explanations were far shorter than the right one, which gives the answer away. The case was rewritten until the advice was only: five apps hold clues (the plan above asks for it), and two clues that are in no link (deliberate distractors).
- **The picture library has no parcel, order or screenshot image.** The order screenshot uses the `notebook` drawing as a stand-in, and its number is in the caption. A real case of this kind needs approved pictures (open question 1).
- **Done (step 6a): the page reads its case from the unit.** The case travels beside the unit as `UnitView.phoneCase`, read from `backend/content/<lang>/phone-cases/<unitId>.json`, validated at server start, and sent only on a single `GET /api/units/:id` (not in lists). The live unit schema rejects unknown fields, so at the cutover it becomes `unit.s1` (a one-line change in `UnitsService`). The page has no `useContent('phoneInvestigation')` any more; the unit in the address picks the story (`stranger` = Noa, `missing-package` = the second case, a demo unit whose stages 2–4 still play Noa's shared content until step 6b). Tests: `units.routes.test.ts`, `ready-content.test.ts`, `unit-switch.test.tsx`, `second-case.test.tsx`, and `e2e/screens/phone-second-case.spec.ts` through the real server.

### Units still being built stay out of production (step 6a, fixed)

`backend/content/dev-units.json` lists units that are in the content for development and tests and left out in production (today `missing-package`). Leaving them out of the loader was not enough: `syncReadyContent` only inserts and updates, so a unit synced earlier would stay in `units` and the units repository would still list, open and assign it.

Now the content says which units it withholds (`ReadyContent.withheldUnitIds`), and the production sync sets their rows to `status = 'draft'`. The units repository serves a ready-made unit only while it is `approved`, so a withheld unit cannot be listed, opened, assigned, played or shared, in any language. Nothing is deleted: the unit's rows, its translations and the progress saved in it stay, and the next sync that shows the unit sets it back to `approved`. No migration is needed (`status` is an existing column). Tests: `backend/test/repositories/postgres-repositories.test.ts` (withheld unit hidden, rows and progress kept, shown again) and `ready-content.test.ts`.

### The Bee Kingdom reads its unit (step 6b)

Stage 2 is now one engine for every unit, and it reads only version 5 `s2`. The old split (`isRichUnit`: Noa's worlds from the frontend's content files; everyone else the unit's own messages in every world) is gone from the game. Noa's stage 2 is data like any other.

**What the game plays.** `kingdomPools(s2)` (in `shared/`, so the game and the validator use one rule):

| World                | Plays                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| garden, city, night  | its own `worlds[].messages`, or the common pool `s2.messages`                                            |
| boss                 | its own `worlds[].messages`, or the messages of the other three worlds (a pool they share is there once) |
| any pool             | only the first 20 messages (`LIMITS_V5.messages.use`)                                                    |
| basic level (`easy`) | leaves out `hardOnly` messages _after_ that cut, and so plays 5 safe and 6 red flags at most per world   |

`worlds[].opening` replaces the text of the line on entering a world; its title stays the game's, as does the world's name. Without an opening the game's own line is used (the city's has another line when no message the city plays has a `realFrom`). `lesson` is the unit's or the game's.

#### Contract changes, each from what Noa's gameplay needed

| Added                                      | Why                                                                                                                                                                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `marks: [{ sign, words }]` on a message    | Noa's lens marked several phrases and named several signs in one message (and one grey safe message). A message had one `sign` and one `words`. `sign`/`words` stay the red flag's main mark; `marks` are the others |
| `s2.messages` optional                     | Noa has a pool for each of garden, city and night, so a common pool would be a copy. It can be left out only when all three worlds have their own (`missing-list` otherwise)                                         |
| A world's pool has the pool minimum        | `worlds[].messages` takes at least 6, like the common pool                                                                                                                                                           |
| Playability at the basic level (validator) | Every pool the game plays needs at least 3 safe messages and 3 red flags _after_ the cut to 20 and without `hardOnly`. The old rule counted before the cut and let a pool of only grey cases through                 |

Not needed, so not added: a title for an opening (the game's titles fit every unit), a name or a completed line for a world (the game's own).

**The lens** reads only the message: the red flag's `sign` and `words`, then its `marks`, and `realFrom` shows the impersonation sign. It no longer matches the content's regular expressions (`warningSigns`), which were Hebrew-only phrases for Noa's messages.

**How it travels** (until the cutover, like the phone case): the server reads `backend/content/<lang>/bee-kingdoms/<unit ID>.json`, checks it with `problemsOfBeeKingdom` at start, and sends it on a single `GET /api/units/:id` as `UnitView.beeKingdom`. A rich unit must have one in each of its languages, a translation changes only texts (`translationProblemsV5`), and a unit with its own `s2` may not have one. A unit with its own `s2` plays that, which is already version 5 `s2` (version 4's is a subset), so there is no conversion. At the cutover `kingdomOf` becomes `unit.s2`.

#### The two units

- `stranger` (Noa): a pool for each world, openings and lesson, `marks`, `realFrom`, grey cases. Converted from the old content by `node backend/scripts/convert-stranger-kingdom.ts` (legacy content kept in `frontend/src/content/stranger-v5/legacy/kingdom.*.ts` until the cutover).
- `missing-package` (a delivery-fee scam): one common pool of 14 messages, a city opening and a lesson of its own. The same game, no code changed for it. The Hebrew and Arabic texts are new and need a review (they are also hidden in production).

#### What the conversion changed, honestly

- The old lens found phrases by regular expressions, and which phrases it found differed by language. Two adjacent phrases of the same sign are now one mark in both languages (so `סוד` + `בינינו` is `סוד בינינו`), except two messages where Hebrew has a word between them and Arabic does not (the converter lists them). Effect: in Arabic a mark now covers the space between two phrases, and nothing else changes. Without this the Arabic would have had a different number of marks than the Hebrew, which the translation check refuses.
- A lens mark that was a fragment of a word (`סוד` inside `הסודית`) is kept as it was.
- Nothing else changed: `kingdom-parity.test.ts` checks, in both languages, every message in every world, the boss's pool at both levels, each opening, the lesson, and for each message the phrases the lens marks and the signs it names.

**Limits:** the game's own texts (world names, completed titles, the boss's lines, the brief) are still the frontend's content, per language. The content's Hebrew texts for `missing-package` and the new Arabic ones are unreviewed.

### Time Machine reads its unit (step 6c)

The server checks each language in `backend/content/<lang>/time-machines/<unitId>.json` and compares translations before serving the stage through `UnitView.timeMachine`. At cutover the presentation builder takes `unit.s3` directly. The production repository also excludes withheld ready units on every read, even after a development sync reapproves a row.

A simple case supplies warnings, replies and optional tricky messages. The game places them among ordinary messages. A scripted week supplies all three screens in chronological order. Each warning appears once by ID because stop detection, replay and scoring share that ID. Noa's script keeps all 13 warnings. Screens can set a picture from the catalog and the story can set its opening alerts and five captions. Captions are retained in the plan. The current scene does not display them.

### The Swarm reads its unit (step 6d)

Stage 4 is one engine for every unit, and it reads only version 5 `s4`. `rich` no longer decides anything in it.

- **The data.** `s4` already had the friend, scenario, actions and an optional lesson, and `friendGender` (`female` or `male`). Nothing new was added to the template. Noa's own `s4` is reused exactly: her Swarm (`backend/content/<lang>/swarms/stranger.json`) repeats her friend, scenario and actions, and adds `friendGender: "female"` and the lesson the game used to hold for her. The loader refuses a Swarm whose actions differ from the unit's own `s4`, so the two cannot drift.
- **The texts by gender.** The game's own words (how to play, and the line when the friend appears) are written three ways per language in `content/<lang>/swarm.ts`: for a girl, for a boy, and neutral for a unit that does not say. The old split between "rich" texts (for a girl) and "other units" texts (neutral) is gone.
- **Incomplete stages are refused, not filled in.** The general set of actions, the default "why", the cutting of long texts and the "needs at least N" fallback are removed from the game. A Swarm with fewer than 6 helpful or 4 harmful actions, an action over 40 characters, or a missing friend or scenario does not pass `problemsOfSwarm` and is refused when the server starts or the unit is saved. The game plays the first 10 helpful and 8 harmful actions.
- **How it travels,** like the other stages: `UnitView.swarm`, from `backend/content/<lang>/swarms/<unit ID>.json`. Every rich unit has one in each language, a translation changes only texts (the same friend gender, the same number of actions), and a unit with all of its own stages has none. At the cutover `swarmOf` becomes `unit.s4`.
- **Missing Package** has its own stage 4 in both languages: Yuval (a boy), eight helpful and five harmful actions about a delivery-fee message, and a lesson. The new Hebrew and Arabic texts need a native review.
- **Tests:** `squad.test.ts`, `SwarmPage.test.tsx` (Noa with a girl, Missing Package with a boy, in the real page), `ready-content.test.ts`, `units.routes.test.ts`, `shared/test/unit/swarm.test.ts`, and the browser test `e2e/tests/swarm.spec.ts`.

**Not changed:** the game, its drawing, animations, scoring and controls.

### QueenB reads each stage's data (step 6e)

QueenB's opening line and her hints come from the stage, and `rich` decides nothing in them.

- **The data.** Every stage of the template already had an optional `opening` and `hints` (`QueenBLines` in `unit-v5.ts`); nothing was added to it. The stage route finds them once (`stageLinesOf`: the data the server sent for the stage, or the unit's own `sN`) and gives them to the opening line (`QueenBOpening`, through a context) and to the chat bee (the buddy's stage place). `Phone Investigation`'s connection-specific hints are a different thing (`story.hints` in the evidence board) and are untouched, so their priority is the same.
- **Defaults.** A stage with no `opening` or no `hints` gets the general ones in her language: `stageOpenings` and `hints` by stage number in `content/<lang>/queenb.ts`. The old "rich" lines, the `otherUnits` block and the separate `'stage-4'` hints are gone; each general line is the former generic one, so a unit without lines sounds as before.
- **Noa's lines** moved, word for word, into her stage data in Hebrew and Arabic (`backend/content/<lang>/{phone-cases,bee-kingdoms,time-machines,swarms}/stranger.json`). The stage 4 hints are the ones the Swarm page used to have.
- **Missing Package** exercises custom openings and hints in both languages as a test fixture. It stays in `dev-units.json` even after language review.
- **The converters keep them.** `convert-stranger-v5.ts` and `convert-stranger-kingdom.ts` read the file they rewrite and keep its `opening` and `hints` (`scripts/keep-queenb-lines.ts`), so running them again cannot erase Noa's lines. `keep-queenb-lines.test.ts` checks it for both converters and both languages.
- **The time machine has no `opening`.** Its introduction is the story's `plea` (the guide's first line), which is the existing experience; the stage has no brief line to put an opening in. So stage 3's data has no `opening` (Noa's was the same as the general one) and the game does not read it; its `hints` are used.
- **Tests:** `stage-lines.test.tsx` (both units have lines in every stage and language, a stage without lines uses the general ones), `answers.test.ts` (`hintsFor`), `Buddy.test.tsx`, and the existing page tests.

**Not changed:** her drawing, animations, timing and the chat.

### The other three units as version 5 (step 8)

`bully` (cyberbullying), `share` (oversharing) and `feed` (comparison and self-esteem) are written as whole version 5 units, in Hebrew and Arabic: `backend/content/<language>/v5-units/<unit ID>.json`.

- **Not served yet.** The site still plays their version 4 units; these files are not read by the server, so production is unchanged. At the cutover they replace the version 4 entries in `units.json`, and no `rich` flag, sidecar or special page is needed for them.
- **Stage 1 is redesigned, not copied.** The version 4 clues were six lines of text. Each case is now a phone built from the catalog only: `bully` has a class group, an excluded group, a private threat, a screenshot and a note (7 clues, 4 connections); `share` has a story, a photo with its place, a post with a tag, a group message, a public profile and a friend's comment (6 clues, 4 connections); `feed` has edited posts, a suggestion by the algorithm, a like-checking note, a screen-time report and a deleted post (6 clues, 4 connections). Each connection has one right and three wrong explanations of similar length, and no clue is left unused. `feed` is now an ordinary investigation: its special page and its "fix the feed" game are not part of version 5.
- **Stages 2 to 4 keep their content.** The messages, warnings and actions are exactly those of the version 4 unit (a test compares them); they only gain the IDs version 5 needs for warnings. Each unit's Swarm has its friend's gender (Omer a boy, Shaked and Noy girls) and a lesson.
- **Every stage has QueenB lines of its own** (stage 3 has hints only).
- **Checked by tests:** `backend/test/content/v5-units.test.ts` (valid in both languages, no advice, Arabic is a faithful translation of Hebrew, nothing of version 4 was lost, QueenB lines) and `frontend/src/content/all-units-engines.test.ts`, which builds all five units (Noa, Missing Package and these three) in both languages through the same four engines: the phone view, the Bee Kingdom plan, the Time Machine plan and the Swarm squad.
- **Needs review:** all new Hebrew and Arabic texts of the three cases and QueenB's lines, by a native speaker, and the three cases by an educator. They are the first drafts of the investigations.

**Not changed:** the games, the phone's design, and the version 4 content that production plays.

### Assemble the four production units (step 9a)

**Done.** The four production units are eight whole version 5 documents, `backend/content/<he|ar>/v5-units/<unit ID>.json`: `stranger`, `bully`, `share` and `feed`, each valid on its own with no side file.

- **Stranger** is assembled by `node backend/scripts/assemble-stranger-v5.ts` from what production serves today: the metadata of her short version 4 unit in `units.json` (`id`, `n`, `lang`, `title`, `summary`, `skills`) and her four stage files (`phone-cases/`, `bee-kingdoms/`, `time-machines/`, `swarms/`). Each stage is copied exactly, so IDs, pictures, scripted conversations, marks, QueenB's lines and every text are unchanged. `rich` is dropped (version 5 has no such field) and no `demo` flag is added, because her version 4 record has none. Her version 4 `s4` is checked to equal the Swarm's friend, scenario and actions.
- **Same structure for all four:** `templateVersion`, `id`, `lang`, `n`, `title`, `summary`, `skills`, `s1` to `s4`.
- **Not touched:** the side files, `units.json`, `rich`, the server's routes and loaders, the frontend runtime and the database. The documents are not read by the server yet.
- **Out of scope:** `missing-package` stays a development fixture and has no document.
- **Tests:** `backend/test/content/production-units-v5.test.ts` (exactly four units and eight documents, matching the IDs and numbers production loads; each document valid; Hebrew and Arabic share every ID and structure by `translationProblemsV5`; each assembled stage equals its existing stage file, and every text of every stage file is in the document) and `frontend/src/content/all-units-engines.test.ts` (each of the eight documents through the phone view, the Bee Kingdom plan, the Time Machine plan and the Swarm squad, from its own JSON alone).
- **Advice left as is:** the validator's advice on stranger is `unused-clue` (her six deliberate distractors), `option-length` (11 wrong answers shorter than the right one, in her own wording) and `apps-with-clues`. The other three units have none. Neither is a rule, and changing her wording would change content, so a person decides.

Before cutover, verify that the migration input contains exactly these four IDs, each with one Hebrew and one Arabic document, and use the same four IDs for the production gameplay checks.

### The validation endpoint (step 9b)

`POST /api/units/validate` (teachers only) checks a version 5 draft and saves nothing. It reads no unit and writes no row.

- **Answer:** always `200` `{ ok, problems, advice }`, also for a draft that is not valid. `advice` is calculated only when there is no problem. A missing `unit` in the body is `400`.
- **The same validator:** `checkDraftV5` in `shared/` (`validate-draft-v5.ts`) runs `parseUnitV5` and `adviceV5`, so the editor and the server say the same thing.
- **A draft is content only:** `id`, `n`, `demo`, `mine` and `rich` are refused, each as an `unknown-field` problem at its own name. No new problem code was added, so the create-unit page's messages need no change.
- **Size:** the route reads its own body, up to 512 kB, and only after it has checked that a teacher is asking. The rest of the API keeps 100 kB. Noa's largest document is about 82 kB formatted.
- **Not built, by decision:** `against=<unitId>` (translation comparison) waits for step 9c, when a v5 original exists in storage.
- **Tests:** `backend/test/routes/units-validate.routes.test.ts`: all eight production documents without their server fields, each server field refused, invalid drafts with 200, 400, 401, 403, 413, the limit kept elsewhere, and nothing saved.

### Saving version 5 units, on storage of their own (step 9c.2)

**Decision:** there is no version 4/5 union at runtime. Version 5 persistence is built and tested beside the live version 4 code, and takes its place at the cutover.

- **Integration:** Step 9d connects these services to the memory-only demo. The live v4 container still uses its own repositories.
- **Create:** a draft is checked with `checkDraftV5` (the validation endpoint's check). A problem, including a draft that sets `id`, `n`, `demo`, `mine`, `rich`, `source` or `status`, is a 422 `invalid_unit` with the problems in `details`, and nothing is saved. The server gives the ID and the owner, and the unit starts as a `draft` of source `teacher` (`ai` for Step 10, set by the caller and never by the draft).
- **PostgreSQL:** the existing tables, with no migration. One statement writes the `units` row and the `unit_translations` row (`template_version = 5`, in the unit's own language), so neither exists without the other. A saved document that no longer fits version 5 is reported and left out when read.
- **Local:** an in-memory implementation with a store of its own. It does not use the file format of the live version 4 data, so nothing it holds can reach the version 4 repository. File persistence for version 5 comes with the cutover's file format.
- **Tests:** one contract (`units-v5.contract.ts`) runs on memory and on PGlite with the real migrations. It saves and reads back all eight production documents, and checks IDs, ownership and copies. Postgres-only tests check the two rows, atomicity, a broken document, and that the live repositories and ready-made units are unaffected. `units-v5.service.test.ts` checks the rules.

**Known hazard at the cutover:** the version 4 repository drops a version 5 row from lists, with a warning, because it cannot read it. So version 5 rows must not be written to a database that version 4 code serves, which is why nothing is wired.

Keep published units read-only. Decide how to preserve assignments and progress before allowing changes to published content.

### Reading and editing version 5 units, with ownership (step 9c.3)

These rules apply in the isolated v5 demo. The live v4 API is unchanged.

| Who and what                                              | Result                                                                              |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A teacher reads or lists a unit they made                 | The unit, with its `revision`                                                       |
| Another teacher's unit, a ready-made unit, a missing unit | The same 404 `unit_not_found` for all three, so IDs are not revealed                |
| A student reads a draft                                   | 404, even if assigned. A published (`approved`) unit only with an assignment        |
| A student lists or edits                                  | 403 `teacher_required`                                                              |
| A student creates                                         | 403 `teacher_required` before validation                                            |
| The owner edits a draft                                   | The content is replaced; ID, owner, source, status, creation time and language stay |
| The owner edits a published unit                          | 409 `unit_published`, nothing changes (no revisions exist yet)                      |
| An edit from a revision that is no longer current         | 409 `unit_changed`, nothing is written                                              |
| An edit that changes the language                         | 422 `invalid_unit` with a `lang` problem (translations are 9c.4)                    |

- **Every edit** runs `parseDraftV5`, the parser shared with `checkDraftV5`, so a draft that carries `id`, `n`, `demo`, `mine` or `rich` is refused as on creation.
- **No silent overwrites:** an edit says which `revision` it started from, an opaque token that changes with every save. The write applies only if the unit still has that revision and status, in the same step. In PostgreSQL it is one `update ... where`, with the revision taken from `unit_translations.updated_at` to the microsecond, so no schema change. Of two edits from the same revision, exactly one is saved (tested on both repositories).
- **Published units** are not directly editable yet. Revision management (a new revision for a published unit, protecting assignments, scores and saved progress) is deliberately not built.
- **New error codes:** `unit_changed` and `unit_published` (409).
- **Tests:** the same contract on memory and PGlite (edit, keep, stale, simultaneous, status, other language, copies, `listByCreator`), Postgres-only checks (only the content row changes, a unit published meanwhile is not overwritten, ready-made units are unreachable), and `units-v5.service.test.ts` for the ownership matrix.
- **The size limits** are now tested on a real socket with the whole body sent: exactly 413 `payload_too_large` over 512 kB on the validation route (including `/validate/` and other casings) and over 100 kB elsewhere. The earlier test that also accepted a reset connection was removed.

### Ordinary content for empty apps (background)

A case fills only the apps its story needs, so the rest of the phone would open empty and a generated case would look unfinished. The game fills them: `frontend/src/content/phone-view/background.ts`, in Hebrew and Arabic, written as v5 items so the screens show it by the same code as a case's own.

- **Only an empty app gets it.** An app the case has any item in (or, for messages and notes, any chat or notebook) is shown as the case wrote it, never mixed with background. Noa's phone has every app filled, so it gets none.
- **It is never evidence.** It has no `clue`, its ids start with `bg-` (a case's own id wins if one clashes), and the board is built from clues only. A test checks that the board of a case holds its clues and no more.
- **It is the same every time.** No clock and no randomness: it depends on the language and on the phone's day, and the calendar's events are days counted from that day. The phone's day, clock, weather and calendar names default the same way (`phone-view/defaults.ts`) when a case sets none.
- **It is about nobody.** Family, school, a pet, a pizza, a ball: no character of any story. A test checks that no name from the cases is in it.
- **Teachers and the AI never write it,** and it is not in the template: nothing in `s1` refers to it.
- **It is valid v5,** and a test runs it through the validator.

The phone's look is untouched: the same twelve icons, dock and screens.

A call with no chat of the same name used to be hidden by the calls screen; it now shows with its own name.

### The isolated version 5 demo (step 9d)

One mode at a time; production stays on v4 and nothing is converted at runtime.

- **Start:** server `npm run dev:login:v5 --workspace @beesafe/backend` (sets `UNITS_V5_DEMO=true`); client `npm run dev:v5` / `build:v5` / `preview:v5` in `frontend` (Vite mode `v5demo`, which sets `VITE_UNITS_V5_DEMO=1`).
- **Isolation:** `createV5DemoContainer` (`backend/src/container-v5.ts`) is memory-only. It is refused with `NODE_ENV=production` or `DATA_STORE=supabase`, and `createContainer` (v4) refuses the flag. It never reads or writes Supabase or the v4 data file.
- **Content:** only `backend/content/<he|ar>/v5-units/*.json` (stranger, bully, share, feed), validated on load. `missing-package` stays a test fixture.
- **API (same paths):** `GET /api/units`, `GET /api/units/:id`, `POST /api/units`, `POST /api/units/validate`, and new `PUT /api/units/:id` `{unit, revision}` (draft only; stale revision 409 `unit_changed`, published 409 `unit_published`). Document routes take 512 kB.
- **Client:** `stagePageV5` gives every unit the same four pages (1 phone investigation, 2 Bee Kingdom, 3 Time Machine, 4 Swarm); `stagesOfUnitV5` reads `unit.s1..s4`. No `rich`, `phone-feed` or `phone-generic` in this path.
- **Tests:** `backend/test/routes/units-v5-demo.routes.test.ts`, `backend/test/content/ready-content-v5.test.ts`, `frontend/src/pages/stage/v5-demo-routing.test.tsx` (including an unfamiliar ID), and `npm run test:e2e:v5` (ports 3101/5175).
- **Known differences:** the map card of Noa's unit loses its `rich` tint and sample "assigned" line; storage is memory-only; stage 3 is not rendered in the jsdom test (Pixi cannot load there), only in the browser test's page table.
- **Deferred:** published-unit revisions, persistent local storage, translations, AI generation, production migration.

## 12. Demo plan

**Goal.** A teacher creates a unit manually or with AI, reviews it, saves it and plays all four stages from the saved draft. Use a separate v5 demo environment with isolated storage. Production stays on v4 until the coordinated cutover. No dual-version runtime or live Supabase writes.

The four engines, eight production documents, draft validator and isolated creation and editing services already exist. The isolated demo connects them. Its browser tests cover opening the pages. Completing a full unit through the editor is still a demo acceptance check.

| Order                               | Work                                                                                                                                                           | Done when                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1. Teacher authorization (built)    | Require an authenticated teacher in the v5 creation service. Keep ownership, source, status and IDs under server control.                                      | A student cannot create a unit. Only the owner can read, edit or preview a private draft.                     |
| 2. Save and preview (built in demo) | Connect create, read and edit in the isolated demo. Use the shared draft parser on every write. Load the saved unit by ID into the existing four engines.      | A teacher can save, reload, edit and play a new unit without adding a file or changing game code.             |
| 3. Basic translations (9c.4)        | Let the owner save and preview a second language. Validate the draft and compare it with the original using `translationProblemsV5`. Keep the original intact. | Switching languages preserves IDs, connections and gameplay. Reject a mismatched translation.                 |
| 4. AI generation (10)               | Generate a v5 draft from the teacher's topic, age group and choices. Use the same validation and editor as manual creation.                                    | The teacher can correct errors and explicitly save a valid result. Generation alone never saves or publishes. |

**In parallel**, the frontend teammate owns the create-unit UI. Agree on request and response examples, field errors, the revision token and preview navigation using the [authoring contract](unit-authoring-contract.md). Integrate manual save and preview first so the walkthrough works while AI generation is being built.

### Translation follow-up after AI generation

- [ ] Add AI translation in both directions (Hebrew ↔ Arabic) for teacher-created and AI-generated units. Reuse the translation storage and preview from 9c.4. Let the teacher review and correct the translation before saving it under the same unit ID.
- [ ] Test both directions. Run `translationProblemsV5`, save, reload and switch languages. Confirm the original is unchanged and both versions preserve clue IDs, connections, correct answers and gameplay across all four stages.

### Basic concurrency for the demo

- Keep creation atomic. A failed save leaves neither a partial unit nor an orphaned translation. Disable repeated Save clicks while a request is pending.
- Keep the existing optimistic check. Send the revision loaded with the draft on every edit. In storage, check the revision and draft status as part of the write. Return the new revision on success. Never silently retry a stale write.
- If two tabs save from the same revision, exactly one succeeds. The other receives `409 unit_changed`, keeps its unsaved text and offers to reload the latest version. Test this on both repositories and once in the editor.
- Apply the same check to translation edits. If the original changed since translation began, require a fresh comparison before saving. Keep published units read-only.

### After the demo

Before enabling publishing, protect simultaneous edits and publishing in one transaction and test that race. Complete translation approval and student access checks before assigning units. Students may play only approved, assigned units, with the original language as fallback for unapproved translations.

Follow [section 15](#15-replacing-v4) for the production cutover. Revision history and editing published content are separate follow-ups. PR #32 retires educator sharing from the UI. Do not add sharing or copying from that feed to the v5 editor.

## 13. Demo acceptance check

1. Create a manual unit on a new topic. Show a validation error, correct it, then save and reload by its server-generated ID.
2. Open the same draft in two tabs and demonstrate that a stale save cannot overwrite the newer edit.
3. Generate a second draft with AI, review it and save it through the same flow. Preview a translated version and confirm the original is unchanged.
4. Play a saved unit from the real demo API through Phone Investigation, Bee Kingdom, Time Machine and Swarm. Verify the unit's clues, messages, warnings, actions, QueenB hints and ending. No hardcoded unit ID, mock data swap or game code change.
5. Check that a student and a different teacher cannot open the private draft. The demo ends at owner preview. Publishing and assignment are production checks.

Preserve the existing phone design. Use focused browser checks for this flow. Repeat the full Hebrew and Arabic visual comparison at 390px and 1280px only if rendering or layout changes.

## 14. Still open

1. Who approves new photos for the picture library.
2. Agreeing on this plan with Shira (database tables, AI files and prompt), and recording it in [decisions.md](decisions.md).

## 15. Replacing v4

**Target:** one v5 application, one unit format and one page per stage. Prepare and test the replacement while v4 serves production. Keep the rollback release outside the new runtime. AI generation and automatic translation can ship independently.

### A. Build the replacement on isolated storage

- [ ] Record the exact deployed v4 backend and client builds, configuration and database migration level. Keep a reproducible rollback release. Separate integration changes from the teammate's editor work.
- [ ] Connect the v5 catalog to durable storage in a staging environment. Keep the memory demo's production and Supabase guards. Reuse the real authentication, session, class, assignment and progress services. Verify that drafts, edits and progress survive a restart. Support the local file store if it remains a deployment target.
- [ ] Make the eight reviewed JSON files the input to an explicit, repeatable import. Serve approved ready units and translations from the database. Check the row version, JSON version, ID and language together. A startup version mismatch must stop the server before any content write.
- [ ] Check the student list and direct reads together. The demo list currently looks up assigned IDs only in the ready catalog. Resolve eligible assigned teacher units too. Keep drafts private and require approval for student-facing translations. Preserve current assignments and inventory any access that still depends on educator sharing before retiring its API.
- [ ] Coordinate the editor handoff with its owner. Use typed v5 responses throughout list, detail, save and preview. Verify a real teacher can create, reload, edit and play a draft. Preserve the stale-save warning. If publishing is enabled, serialize publishing and editing on the same unit and test a simultaneous attempt.

### B. Rehearse conversion and recovery

- [ ] Use a disposable copy of the current database. Inventory all unit IDs, sources, languages, versions, statuses and dependent records. The only ready units in scope are `stranger`, `bully`, `share` and `feed`, each in Hebrew and Arabic. Stop for unexpected records, including new teacher units. Give each an explicit offline migration or preservation plan before proceeding. Never silently skip or delete them.
- [ ] Produce a dry-run report. Validate all eight documents and four translation pairs. Update the existing translation rows in place, including `template_version` and `content`. Preserve unit IDs, ownership, ordering and approval state. Apply the reviewed saved-board mapping from section 11 only to affected `stranger` case rows. Review every dropped or unmapped item. Verify a second run makes no changes.
- [ ] Compare before and after snapshots by key and value for assignments, scores, Bee Kingdom worlds, other boards, accounts and feed links. Check that a partially solved board resumes and a solved board stays solved. Rehearse restoring the snapshot and booting the exact v4 release.
- [ ] Run `npm run check` and the v5 browser suite against the candidate. Exercise teacher and student sign-in, assignment access, language switching and all four games. Complete one unfamiliar unit, reload it and verify progress. Check that `feed` opens the standard investigation. Review the new stories in both languages and verify Noa's phone at mobile and desktop sizes.

### C. Switch the application and data together

1. Schedule a short maintenance window. Pause writes, drain old instances and disable automatic v4 restarts and sync jobs, including development servers pointed at the same database. The old [container](https://github.com/Shirayt/BeeSafe/blob/440aa9583c536f244e62feeb2b8fde1d28e7c90c/backend/src/container.ts) runs [ready-content sync](https://github.com/Shirayt/BeeSafe/blob/440aa9583c536f244e62feeb2b8fde1d28e7c90c/backend/src/repositories/postgres/sync-ready-content.ts) at startup and can overwrite migrated translations.
2. Take a fresh restorable backup, repeat the inventory and compare it with rehearsal. Stop on unexplained changes. Apply the reviewed conversion in a transaction and verify the expected rows before committing.
3. Start the v5 backend and matching frontend together. Refresh cached clients. Keep public writes paused while checking login, both languages, existing scores and boards, and teacher preview with a designated test account.
4. Reopen traffic only if the checks pass. On failure before reopening, stop v5. Roll back an open transaction or, after commit, use the verified before-images in section 19. Restart the matching v4 release only after verifying the reversal. After reopening, preserve any new writes and reconcile them before restoring older data.

### D. Remove legacy code once the switch is verified

- [ ] Make v5 the normal build. Remove the demo selection flags, duplicate containers, v4 unit types and parsers, stage side files and `rich` handling in the loader, map, routing and editor. Keep the four-page routing test in the default suite.
- [ ] Remove `phone-generic`, `phone-feed` and their exclusive assets, texts and tests. Keep the `feed` unit as a standard v5 investigation. Check each reference before deleting shared files. Review default unit selection separately from gameplay.
- [ ] Retire one-time converters and frozen stories after retaining reproducible migration artifacts, mapping files and the rollback release. Keep the regression tests for content, validation, permissions and saved progress.
- [ ] Run the full checks and production build again. Confirm no runtime v4 parser, version switch, legacy phone page or unit-specific game branch remains. Verify a clean install and a restart against migrated storage.

## 16. Integrating class ownership and the teacher dashboard

**Decision for this integration:** use [PR #32](https://github.com/Shirayt/BeeSafe/pull/32) once. [PR #30](https://github.com/Shirayt/BeeSafe/pull/30) closed without merging. Its head `754325d` is an ancestor of #32 at `7b51d36`, four commits ahead of #30. Both were based on `main` at `937007f`. Recheck the heads, migration and ancestry if anything moves. Do not reopen, merge or cherry-pick #30 separately.

| Change                                  | When to ship                                                              | What stays intact                                                        |
| --------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Class ownership and teacher pages (#32) | First, after the ownership migration is verified                          | Live v4 games, existing assignments and progress                         |
| V5 integration with those pages         | Test on the combined branch before releasing #32. Keep the demo isolated. | Four standard game pages, draft ownership and revision checks            |
| V5 production cutover                   | Later, using section 15                                                   | The four unit IDs and eight translations                                 |
| Educator feed backend retirement        | Separate review after the UI is gone                                      | Existing records and any dependent permissions until explicitly migrated |

### A. Protect work and rehearse the merge

1. **Coordinate a checkpoint.** The repository owner and editor teammate identify their changes using `git status --short`, `git diff`, `git diff --cached` and the untracked file list. Include new v5 content, tests and scripts. Exclude credentials, generated output and local data. Review shared files by hunk. Save reviewed changes on separate branches or as separate commits on a private checkpoint branch. No blanket staging, resetting, cleaning or pulling over the shared workspace.
2. **Use a separate worktree.** After the owner saves the checkpoint, fetch the current main and PR heads. Start `codex/integrate-teacher-v5` in a clean worktree from the checkpoint. Keep the teammate's working directory undisturbed. Verify the incoming changes on their own, then merge the reviewed #32 head locally for rehearsal. Do not push this rehearsal merge to main.
3. **Record the baseline.** Run `npm ci` in the new worktree. Capture the results of `npm run check`, `npm run test:e2e` and, on the v5 checkpoint, `npm run test:e2e:v5`. Use isolated test data. Compare failures before and after integration. GitHub's checks for #32 do not include the local v5 changes.
4. **Keep the final history clean.** Make any fixes required for #32 alone on its branch with its author. Keep v5-specific changes on the integration branch. Once #32 lands, base the final v5 branch on the actual merged main and replay only the reviewed local changes, especially if GitHub squash-merges #32. Reuse reviewed resolutions and rerun the combined suite. Verify the final diff excludes duplicate migrations and unrelated editor changes.

### B. Resolve the 13 overlapping files by behavior

These files changed on both sides at review time. Git may merge some automatically. Recalculate overlap against the checkpoint, including newly tracked files, and review the result even when Git reports no conflict.

| Files                                                                                                                                                 | Resolution and check                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backend/scripts/local-login.ts`                                                                                                                      | Keep the v4/v5 container choice and test login. Create a teacher before seeding each class and pass its owner ID. Exercise empty assignments in both modes.                                                                                                                 |
| `backend/src/services/class-assignments.service.ts`                                                                                                   | Keep #32's `requireOwnedClass`, `listOwnedClasses`, date fields and batched progress reads. Preserve the local `AssignableUnits` interface, v4 repository adapter and injected v5 catalog. Resolve titles through that interface. No v4 repository requirement in the demo. |
| `backend/test/repositories/postgres-repositories.test.ts`, `backend/test/routes/units.routes.test.ts`                                                 | Keep ownership and progress tests alongside production filtering, stage data and unit access tests. Update class fixtures with explicit owners. Verify both unauthorized reads and writes.                                                                                  |
| `e2e/support/scenarios.ts`, `e2e/tests/arabic.spec.ts`                                                                                                | Seed real owned classes and retain language and game coverage. Replace removed dashboard selectors. Keep `missing-package` out of production and v5 expectations.                                                                                                           |
| `frontend/src/app/routes.test.tsx`                                                                                                                    | Cover the last accessible class, fallback class, empty state, denied routes and stage navigation. Keep the v5 stage loader and saved-state keys.                                                                                                                            |
| `frontend/src/content/ar/index.ts`, `frontend/src/content/arabic-content.test.ts`, `frontend/src/content/content.ts`, `frontend/src/content/types.ts` | Remove obsolete teacher dashboard and educator-feed exports while retaining game types, localized defaults and the v4 phone-feed content still used before cutover.                                                                                                         |
| `frontend/src/i18n/locales/ar.json`, `frontend/src/i18n/locales/he.json`                                                                              | Merge by translation key. Retain game and validator strings, add class-page labels and remove only confirmed unused keys. Check RTL layout and fallback language.                                                                                                           |

Review dependencies outside that list too. Check both containers, local storage upgrades, seed scripts, teacher layout, API responses and CSS. The local store's format 4 describes the storage file and is independent of the unit template version. Have the editor teammate own changes to the create-unit UI, including the removed share step and the new teacher CSS layer.

### C. Verify the ownership migration before releasing #32

The [migration in #32](https://github.com/Shirayt/BeeSafe/blob/7b51d369ead48372c35440e2703c8dfab64e19e1/supabase/migrations/20261219120000_class_ownership.sql) is `20261219120000_class_ownership.sql`. Its presence in Git does not establish what has run on Supabase. The #30 author reported migration-history drift and automatic Render deploys. Confirm both with the release owner. Keep deployment paused or hold the merge until the target is ready.

1. **Inspect first.** The database owner compares the target schema and migration ledger with the reviewed SQL. Check `owner_id`, generated `owner_role`, the unique player ID/role constraint, owner foreign key and index. If schema and ledger already match, skip the migration. If they disagree, reconcile the discrepancy before proceeding. Avoid a blanket `supabase db push` or replay of applied SQL.
2. **Rehearse on a restored copy.** Run the migration's read-only preflight query for every class, including archived classes. Each must have exactly one active teacher membership. Stop for zero or multiple matches. Resolve exceptions with the class owner and record the decision. Check old seed scripts, imports and class creation paths for missing owners. Test that a failed migration leaves no partial schema.
3. **Prepare the release.** Retain the last working v4 build and a verified backup. Test that build against the migrated copy. Old class inserts without an owner will fail, so pause legacy class writers and seed jobs. Verify rollback of teacher access as well as startup.
4. **Apply once with authorization.** Recheck the guard immediately before the release. The database owner applies the reviewed transaction through the agreed Supabase process and records it in migration history only after success. Verify every class maps to its expected teacher, all constraints hold, and class, membership, assignment and progress counts are unchanged. Do not change unit documents in this release.
5. **Release #32.** Merge only after checks pass, monitor the deployment and run the smoke tests below. If deployment fails, pause class writes. Use the verified compatible previous build only if it preserves access controls. Otherwise keep the affected routes unavailable and fix forward. Do not drop ownership columns or restore over newer writes as an automatic rollback.

### D. Release checks

- [ ] **Authorization:** teacher A owns two classes and teacher B owns another. A non-owner with a membership still receives 404 on class reads, assignments and progress. Archived classes and inactive organizations stay inaccessible. A student cannot use teacher routes. Test local and PostgreSQL repositories.
- [ ] **Navigation:** test zero, one and multiple classes, last-class redirect, a stale saved class, switching accounts, direct links and back navigation. Show the switcher only with multiple classes. Review Hebrew and Arabic at desktop and phone widths, including the create-unit page.
- [ ] **Real assignments:** assign a ready unit from the class units page. Confirm that the correct student sees it, another class does not, completion updates progress, and a reload preserves it. Verify completed stages, assignment time and absent due dates. Do not count the editor's simulated class assignment as proof. Keep teacher drafts private until approval exists.
- [ ] **Privacy and performance:** confirm progress queries stay bounded as class size grows. Review whether the UI needs last-visit data before returning it. Do not use a client-supplied visit date as authoritative attendance data.
- [ ] **Game regression:** in v4 keep the original stage routes. In the v5 demo open all four ready units and a newly saved draft through the standard pages. Exercise one full playthrough, including saved progress and a stale edit. Verify Noa's board survives. The `feed` investigation remains available in both languages.
- [ ] **Final evidence:** record tested commits, environment, migration result, CI links, local test outcomes, UI review and any accepted gaps. Stop release for wrong-class access, lost progress, missing content, a failed migration or an unresolved regression.

### E. Follow-ups with separate ownership

- **Teacher frontend:** finish dashboard summaries and replace the simulated assignment step with a real action when eligible units can be assigned. Until then direct teachers to the real class units page.
- **Backend:** audit the educator feed endpoints and `hasSharedUnit` permission checks. Confirm whether old shares should continue granting access. Retire those routes and access paths together after checking callers. Any archiving or table removal needs a separate data decision.
- **V5 team:** continue the isolated demo, AI and translation work in section 12. Keep the four games independent of class ownership. Rehearse section 15 only after the dashboard release is stable.

## 17. Class ownership rehearsal and release instructions (2026-12-20)

Nothing here was run against the live database except read-only queries (`begin read only`, counts and catalog reads, no personal data copied).

### A. What the rehearsal showed

- **Live shape:** one active program, one class with exactly one active teacher and one active student, four ready-made units all assigned to it, two inactive players in no class. The ownership guard (`exactly one active teacher per class`) finds no offending class.
- **Not applied yet:** `classes.owner_id`, `players_id_role_key`, `classes_owner_fkey` and `classes_owner_idx` do not exist remotely.
- **Local rehearsal:** `backend/test/repositories/class-ownership-rehearsal.test.ts` builds that shape in PGlite from migrations 1 to 4, runs `20261219120000_class_ownership.sql`, then runs the dashboard service on the result. The owner gets the class, its four units and its progress. Another teacher gets nothing, 404 on progress and 404 on assigning. A second run of the migration fails and changes nothing. Failure cases (0 or 2 teachers, archived classes) are in `class-ownership-migration.test.ts`.
- **Private schema:** `private.login_identities` and `private.app_sessions` exist remotely, and `anon` and `authenticated` have no schema or table privileges on them (the check in `supabase/checks/education_access.sql`).
- **History discrepancy:** the repo file `20261216120000_initial_tables.sql` is recorded remotely as version `20261216203410` (same name). The other three migrations match by version. The three later records have no stored statements in the ledger. A plain `supabase db push` would see a local migration with no remote record, and a remote record with no local file.

### B. Production migration, for a person to run (not executed)

1. **Freeze:** pick a quiet moment. No deploy of PR 32 yet.
2. **Backup:** take a Supabase backup or snapshot, and note its time.
3. **Reconcile migration history on a disposable copy.** Phase 1 completed the app schema comparison. Follow the reconciliation proposal in section 19 and verify that class ownership is the only pending migration. The rename and storage history recovery are proposed changes. Apply them only after the disposable rehearsal passes.
4. **Re-run the guard query read-only** (the `select ... having count(p.id) <> 1` from the migration) and expect zero rows.
5. **Apply** `20261219120000_class_ownership.sql` once. It is one transaction: if a class has no or several active teachers it raises and changes nothing.
6. **Verify the database first.** Check that each owner equals the expected active teacher, `owner_id` is required, the generated role and constraints match the SQL, the index exists and the migration ledger records the applied version exactly once. Run `supabase/checks/education_access.sql` and confirm all privileges are false. Separately check that the private schema is excluded from the Data API. Test the class page after step 7 before reopening.
7. **Only then** deploy the backend of PR 32. The new code needs `owner_id`. Code from before PR 32 ignores the column when reading, but it cannot create a class once the column is `not null` (the insert has no owner), so the migration and the deploy should be close together, and no class may be created in between (the demo and seed scripts included).
8. **Rollback.** If the original transaction fails, verify the schema and ledger before retrying. If it committed and the ownership-aware build has never served traffic, the database owner can use the SQL below during the same write freeze after verifying that no other migration or writer depends on the new columns. The transaction removes only the ownership objects and their backfilled values. The undo restored the original columns, class and player constraints, and index state in a fresh PGlite rehearsal. Verify the procedure on the restored Supabase copy before relying on it.

   ```sql
   begin;
   set local lock_timeout = '5s';
   set local statement_timeout = '30s';

   drop index public.classes_owner_idx;
   alter table public.classes drop constraint classes_owner_fkey;
   alter table public.classes drop column owner_role, drop column owner_id;
   alter table public.players drop constraint players_id_role_key;

   commit;
   ```

   1. Verify that the write freeze held throughout, including class creation and ownership changes. Record the current schema and ledger state before running the undo.
   2. Run the reviewed undo above and verify that the original schema and memberships are intact.
   3. Inspect ownership version `20261219120000` in the ledger. If it is recorded as applied, use the repair procedure rehearsed on the disposable copy to record it as reverted. Verify the ledger and dry-run result show ownership pending again before any deploy, retry or reopening.

   After the ownership-aware build serves traffic, keep affected routes closed and prefer fixing forward. Use only a rehearsed recovery that preserves ownership and teacher access rules. If restoration is unavoidable, freeze writes and reconcile inserts, updates and deletions on a new restricted copy. Timestamp filters alone miss deletions.

### C. Create-unit frontend, for the teammate

The v5 demo editor generates an unsaved draft from the existing topic form. Teachers review each stage, validate, save privately, preview the four games and reopen drafts for revision-checked edits. A conflict preserves the local text until the teacher explicitly reloads. Restarting the demo server clears drafts. The v4 build retains its original form and simulated assignment. Real assignments remain limited to ready units on the class page.

### D. v5 browser results

`npm run test:e2e:v5` has three projects: `v5` (the demo's own), `v5-shared-specs` (the live app's specs for what the demo shares: class pages, assigning, progress, Arabic, login, map, certificate) and `v5-stages` (stages 2 to 4, WebGL in software, one at a time). The live app's phone-feed, phone-generic and simulated assignment tests are v4-only and are not run in v5.

## 18. Step 10a: AI generation infrastructure (demo, no paid provider)

**Principle:** the AI writes the educational content, the application owns the game mechanics. A teacher's topic goes through the generator, then the shared validator, then bounded correction, then the teacher's review, then the ordinary save.

- **Endpoint:** `POST /api/units/generate`, v5 demo only, teacher only. The request and response are in [unit-authoring-contract.md](unit-authoring-contract.md#9a-post-unitsgenerate-demo-only). Nothing is saved.
- **Service:** `backend/src/services/unit-generation.service.ts` takes a `GenerationProvider` (`backend/src/generation/provider.ts`: a prompt in, text out). It parses the answer, runs `parseDraftV5` (the same validator as every unit, so `rich`, `id`, `n`, `demo`, `mine` and any unknown field come back as problems, never silently removed), then `policy.ts` (the language, no web address, no long number). A failure is sent back to the provider with the problems by place and code, up to 3 attempts in all. After that it is `502 generation_failed` or `504 generation_timeout`. An invalid draft is never returned, and an existing production unit is never substituted (the mock does not read one, and a production unit sent back as a draft fails the `id`, `n` and `demo` checks).
- **Prompt:** `backend/src/generation/prompt.ts` builds the shared format and writing brief from the catalog, using the apps, item types, fields, pictures, limits and connection rules from `@beesafe/shared`. `backend/test/generation/prompt.test.ts` checks those instructions. Every topic uses the same system prompt for its language. The teacher's topic and instructions go in labelled blocks in the user message.
- **Limits:** `GenerationLimits`: 10 requests an hour per teacher, one at a time per teacher, 4 at once on the server, in memory.
- **Privacy:** only the topic, age group, language and the teacher's wishes are sent. No player id, class or student record is read. Nothing the teacher or the model wrote is logged: the log line has the provider, outcome, attempts and time. No draft is saved or published by the call.
- **Mock provider:** `backend/src/generation/mock-provider.ts` writes a valid unit for any topic, in Hebrew and Arabic, the same every time. Its Hebrew and Arabic drafts for one topic are kept in `backend/test/fixtures/generated/` and played through the four builders in `frontend/src/content/generated-units-engines.test.ts` and through the real app (browser test in `e2e/v5-tests`).
- **Not done (10b):** a real provider, its key and cost limits, quality evaluation, and moderation of what a model writes. Not done (10c): translation between Hebrew and Arabic.

### 18a. Cost bounds, privacy rules and the evaluation framework

**Bounds on one request.** The whole request has a deadline of 240 seconds (`deadlineMs`), each attempt 150 (`timeoutMs`, never longer than what is left), and at most 3 attempts. An attempt that runs out of time ends the request: the same call again would be just as slow. Each attempt is told the most its answer may have (`maxOutputTokens`, 16,000). A retry is not made if the tokens used so far, plus what it would send, plus the longest answer allowed, would pass `maxTotalTokens` (60,000): the failure is `502 generation_failed` with `reason: 'budget'`. A deadline that passes is `504`. Tokens are counted from what the provider reports (`onUsage`), and estimated at two characters a token when it does not. The response carries `usage`.

**Privacy rules.** The request is refused (400) if it holds a web address, an e-mail address, a `@name`, or more than 8 digits in a run (phone or ID, in Latin, Arabic-Indic or Persian digits). A draft is refused if it holds a link, a long number, or an e-mail address not at a reserved domain (`.example`, `.test`, `.invalid`, `example.com`). These are floors: they cannot know a real person's name, a school, or content unfit for an age. Both stay with the teacher's review, and with a **moderator**, a hook the service already has (`Moderator` in `policy.ts`) that gets every text of a draft with its place and answers the places it refuses. A moderator that fails is not a yes. None is connected: it is a decision for step 10b.

**The evaluation framework** (`backend/src/generation/evaluation.ts`, `npm run eval:generation --workspace @beesafe/backend -- --provider mock --out eval-runs/mock`).

- _Fixed set:_ 6 unfamiliar topics for three age groups (fake giveaways and game impersonation for 10 to 12, AI fake photos and social media manipulation for 13 to 15, fake job offers and financial scams for 16 to 18), each in Hebrew and Arabic: 12 cases. The set has a name (`topics-2026-12`). Do not change it between candidates.
- _Run through the real service,_ so the correction loop, the budget and the policy checks count. It reports first-attempt validity (the model alone), final validity, attempts, median and 95th-percentile time, tokens, and cost per valid draft (with `--input-price` and `--output-price` per million tokens; not reported when unpriced).
- _Measured by a program (signs, not grades):_ topic grounding; clues, apps with clues, connections; the validator's advice; balance of the wrong explanations' length; weak wrong explanations (an "always" or "never", or nearly the right one); overlap of the warning signs between stages 2 and 3; the stage 4 friend named in stages 1 to 3; words per sentence against the age; repeated text.
- _Rated by a person_ (`rating-sheet.md`, written for every run, 1 to 5): educational accuracy, logical connections between clues, quality of wrong explanations, age appropriateness, consistency across the four games, and the quality of the Hebrew or Arabic. A native reader rates each language, and a second reader rates the same drafts to check they agree.
- _Output:_ `report.json`, `report.md`, `rating-sheet.md` and `drafts/<case>.json`. `--compare a/report.json b/report.json` prints candidates side by side. Runs go to `eval-runs/`, which git ignores.
- _The mock's result is the baseline, and it shows its limits:_ 100% valid on the first answer (it is a template), the same sentences repeated, and a weak wrong explanation in a quarter of its options. A model that does worse on validity and better on these measures is the better one.

## 19. Database release plan

This is the current execution order. Sections 15–17 give the detailed checks and historical rehearsal results. Keep the two releases independent so a failed unit conversion never requires undoing class ownership. Hold paid generation until the database work is verified. For the hackathon, section 20 narrows this: paid generation for new units only, after class ownership passes its gate.

The last read-only Supabase check found one class with one active teacher, no ownership columns, four approved ready units (`stranger`, `bully`, `share`, `feed`), eight v4 translations (Hebrew and Arabic), no other units and three `stranger` case rows. Treat these as a baseline. Recount on the target before each release. Keep `missing-package` out of production.

### Blocking finding from the read-only rehearsal

**Release B is blocked.** All eight approved v4 JSON documents matched PR #32 revision `7b51d36` by JSONB equality. The unit rows do not describe the version of a student's saved board. Running the current converter in memory on the three live `stranger` case values produced these results. No player identifiers or payloads are recorded here.

| Input cards | Cards retained | Links retained | Decision                               |
| ----------- | -------------- | -------------- | -------------------------------------- |
| 5           | 5              | 2 of 2         | Verify in both game readers            |
| 4           | 4              | 0 of 0         | Verify in both game readers            |
| 4           | 0              | 0 of 0         | Stop. All four IDs are outside the map |

- [ ] Investigate the historical phone layouts on a secured copy. A position can represent different evidence in different releases. Verify each mapping by meaning, including the nine card entries recognized across the live boards. The converter has 18 distinct legacy map keys in total. Those keys describe the supported catalog, while nine counts entries observed in this snapshot. Never infer the original release from board version 1 alone. Add anonymized fixtures covering all observed shapes, repeated runs, order, link validity and solved status.
- [ ] Require a reviewed mapping or a documented owner decision for any unrecoverable progress. Default to retaining the original and blocking conversion. The existing converter returns an empty candidate with a review flag when every card is unmapped. Add a regression in Phase 2 that proves an all-unmapped board blocks the importer and leaves the original value intact. Repeat the inventory under the write freeze and block on new unexplained differences. Keep protected originals separate from Git and delete temporary copies according to the agreed retention period.

### 1. Preserve the integration and establish the database baseline

#### Phase 1 execution plan

1. Record the integration commit, the PR source commits and the candidate for release A. Check ancestry and working-tree changes.
2. Rebuild the pre-ownership app schema from the four committed SQL migrations in a fresh local database. Compare its tables, columns, constraints, indexes and access controls with a catalog snapshot from a read-only transaction on the configured Supabase target. Compare the full migration ledger separately, including storage history.
3. Record reproducible evidence and classify each difference. A timestamp match or matching table names alone cannot justify repairing the ledger. Identify the exact reconciliation needed and any missing input. Re-run the existing local ownership tests for the integration baseline.
4. Record the status of the live deployed revision and a verified backup restore. Keep either item open if it cannot be independently verified. Phase 1 authorizes local tests, read-only inspection and documentation. Production migration and ledger changes require a separate release step.

- [x] The combined PR #32, editor, provider skeleton and PR #33 work is checkpointed locally at `417ce8c`.
- [ ] Record the deployed revision and retain a runnable rollback build for each release. Confirm who controls Supabase and automatic deployments before merging anything.
- [ ] Compare the remote migration ledger and actual schema with a fresh local reconstruction. The initial tables use local version `20261216120000` and remote version `20261216203410`. Account for the three earlier storage migrations and verify the private auth tables. Follow section 17 before renaming files or repairing history. Never replay existing tables or run a blind database push.
- [ ] Restore a backup into a restricted disposable database. Verify the restore, migration history, permissions, class memberships, assignments, unit IDs and translations, scores and saved state. Keep exports and credentials outside Git. The synthetic PGlite rehearsal alone does not establish restore readiness.

#### Phase 1 audit results

- The integration checkpoint is `417ce8c`. PR #32 head `7b51d36` is an ancestor through merge `66c45d3`. PR #33 head `678c6e1` was applied as a patch in the checkpoint. The integrated Time Machine uses the v5 stage data alongside the redesign. The ownership and production-unit suites passed 57 tests. The Time Machine and unit-engine suites passed 106.
- A fresh PGlite database built from the four pre-ownership migrations matched the configured Supabase catalog on 13 app tables, 98 columns, 68 constraints and 30 indexes. The comparison used qualified object names, column order, types, nullability, defaults, generation expressions and character lengths, plus the full catalog definitions of constraints and indexes. Row-level security flags matched. Neither catalog had app policies, triggers, functions or views in the compared schemas. Supabase grants differ from a standalone PGlite installation. The private-auth privilege check returned false for every checked permission, which is the passing result. All 11 public app tables had row-level security enabled and no policies. Verify Data API schema exposure and behavior on the restored Supabase copy.
- The ledger records the initial migration as `20261216203410`. The stored SQL and the local `20261216120000` file have the same statements after removing comments and normalizing whitespace. The next three app versions match and have no stored SQL in the ledger. Their resulting objects were covered by the catalog comparison. Class ownership remains pending.
- The ledger contains one stored SQL statement for each of the three earlier remote-only entries. They are `20261214212554_create_phone_images_bucket`, `20261214225752_temp_allow_upload_phone_images` and `20261214225914_drop_temp_upload_phone_images`. The configured target has the public phone images bucket and no current policies on `storage.objects`. Preserve the storage history.
- Proposed reconciliation on a disposable Supabase copy. Align the local initial filename with the remote version and update its test fixture and plan references. Recover and verify the original three storage SQL files from the ledger under their existing versions. Keep these files in the Supabase migration chain. The standalone PGlite fixture safeguard and its regression test are in local commit `7e57795`. The fixture skips the three known storage filenames and rejects unexpected predecessors, a missing initial file and an unknown stop point. Its regression test checks that the hook runs exactly once between the initial and later migrations. Update the fixture’s initial filename in the same change as the rename. Compare the complete ledger and review the dry-run output. The class ownership migration should be the only pending entry on a copy of production. Any unexpected pending migration blocks the release.
- The workspace database URL and Supabase API URL both identify project `uzqhvcmexrfgzkeggygg`. Confirm that this is the production target by comparing the project reference with the database configured for the actual Render service. The deployed revision, control of automatic deploys and a successful restore of a real backup are still open. Release A remains a candidate until those checks pass. The integration checkpoint is local and remote availability remains unverified. The PGlite comparison verifies the app schema and provides a local baseline for that rehearsal.

#### Migration history rehearsal checklist

Start this checklist after a real backup has been restored and verified on a disposable Supabase project.

- [x] Recover the three storage statements under the exact filenames listed in the PGlite fixture. A fresh read-only ledger check matched all three version and name pairs to the expected skip-list filenames. Check the actual recovered files against that list. If a verified filename differs, update its skip-list entry in the same commit as the recovered file. Done 2026-12-20: read-only export of the ledger (seven entries: the three storage ones, `20261216203410_initial_tables` and the three app migrations; one stored statement each for the first four, none for the rest). The three files hold their statement unchanged under the fixture's names, with a comment on top. The fixture still skips them, and the whole backend suite passes (836).
- [x] Rename `20261216120000_initial_tables.sql` to `20261216203410_initial_tables.sql`. Update `INITIAL_MIGRATION` in `backend/test/fixtures/pglite.ts` and the link in `docs/plan.md` in the same commit. Search for the old timestamp and distinguish active references from the audit record. Done 2026-12-20: those were the only two active references; the others are this audit record. The PostgreSQL repository, conversion and container tests pass (490).
- [ ] On a fresh disposable Supabase project, test the recovered storage chain with the phone images bucket absent and with it already present. The stored bucket statement contains an ON CONFLICT clause. Compare the resulting bucket row with production, including visibility, file-size limits and MIME allowlists, and confirm the temporary upload policy is removed.
- [ ] Run the full PostgreSQL repository test directory with the recovered files present. Confirm the test fixture skips the hosted storage migrations and still runs the initial hook once.
- [ ] On the disposable Supabase copy, verify the reconciled ledger and confirm the dry run shows only the ownership migration pending. Rehearse applying and reverting ownership. Record the exact successful ledger repair command, the CLI version, the target-selection option and the before-and-after migration list in section 17 before scheduling the release.

### 2. Release A — Malka’s class ownership migration on v4

- [ ] Pin release A independently. Start with the reviewed ownership-aware PR #32 revision (`7b51d36` locally) reconciled with the actual deployed commit. Do not use the combined checkpoint just because its default mode is v4. That build already changes phone item IDs. Verify the exact release A client reads and re-saves legacy boards unchanged on a copy. Compare database snapshots before and after two cold starts, including units, translations and feed rows. Block unexpected startup writes.
- [ ] On the restored copy, run the exact guard from `20261219120000_class_ownership.sql` across all classes, including archived ones. Resolve any class with zero or multiple active teachers before proceeding. Apply the migration once and verify the owner IDs, generated role, both constraints and index.
- [ ] Test a new class, its owner’s dashboard, assignment and progress. A different teacher must see no class or progress and cannot assign. Verify the four v4 units and student progress still work.
- [ ] Verify the actual Render service, branch and deploy controls. `render.yaml` enables automatic deployment and serves the client and API together. Rehearse maintenance mode, connection draining and release selection. Pause local writers, seed jobs, background services and automatic restarts using the target. Prepare the build before locking. Set bounded lock and statement timeouts on the migration connection and abort on contention. Use one reviewed migration runner that respects the SQL transaction and verify its ledger entry before retrying any interrupted attempt.
- [ ] For production, freeze writes and deploys, verify a fresh backup, repeat the guard, apply only the reviewed migration and deploy the ownership-aware v4 build immediately. Old writers cannot insert classes with the new required owner. Repeat the checks before reopening writes. Follow section 17 for rollback.
- [ ] Record this verified ownership-aware v4 release as the rollback target for release B.

### 3. Build persistent v5 storage and the offline conversion

- [ ] Keep the memory demo isolated. Wire a production v5 container to PostgreSQL for accounts, classes, progress and units. The existing `PostgresUnitsV5Repository` selects teacher and AI documents only. Add a ready-unit read path for approved v5 translations, with tests for both languages and missing or invalid records. Confirm teacher drafts survive restart, stay private, and reject stale edits. Keep assignments restricted to eligible ready units. (Section 20, D3, replaces this for the hackathon: a teacher may also assign their own published units.)
- [ ] Separate v5 content updates from server startup. Disable the old v4 ready-content sync for the new release and stop all old instances before conversion. Prove that restarting the new server cannot overwrite a migrated row. The existing JSON and version columns can hold v5.
- [ ] Build a dry-run and transactional apply tool. Compare current translation payloads with the reviewed v4 originals and investigate content drift. Validate all eight replacement documents with `parseUnitV5` and each language pair with `translationProblemsV5`. Require editorial approval of redesigned investigations. Match rows by unit ID and language, preserve metadata and references, and refuse missing, duplicate, unexpected or changed input. Handle newly discovered teacher or AI units separately before proceeding.
- [ ] Run `backend/scripts/migrate-saved-boards.ts` on a restricted export of `stage_state`. It converts an export only. Implement the database write step keyed by player, unit and state key. Compare original values before writing. Review all mapping exceptions, including dropped links or cards and malformed boards. Block on unresolved losses. Verify each board with the real game reader in both languages. Never reset other saved state by default.
- [ ] Use a single transaction-bound PostgreSQL connection for the entire import. The current pooled `Db.query` wrapper cannot guarantee affinity across separate calls. Rehearse a connection failure, a competing edit and a lost commit response. Inspect actual row versions and hashes before retrying. Compare JSON structurally because JSONB can reorder object keys. Preserve exact timestamp precision for conflict checks and reversal.
- [ ] In one transaction, lock and recheck the affected rows, update the eight translation payloads and versions in place, and write only changed case boards. Verify expected keys and counts before commit. A repeat run must be a no-op on identical v5 data and stop on mixed or divergent data. Keep a protected before-image of every changed row.

### 4. Rehearse release B on the restored database

- [ ] Run an isolated production configuration with its own database, auth test accounts and secrets. Verify the project identity before allowing writes. Disable email, external providers and live jobs. Use a PostgreSQL-backed browser configuration. The normal v5 Playwright project starts a memory server and cannot verify migration or persistence. Include a fresh install on an empty database as a separate test of explicit seeding.
- [ ] Run the complete conversion twice and inject a failure midway to prove rollback. Compare IDs, owners, assignments, players, XP, wardrobe, scores, non-case state and private sessions with the baseline. Verify the three previously observed boards individually if still present.
- [ ] Start the production-style v5 build against the copy. Open all four stages of all four units in both languages. Test the redesigned feed investigation, resume a saved board, complete an assignment, check the teacher dashboard and confirm another teacher is denied. Create, edit, reload and preview a new private draft after a server restart.
- [ ] Run the full repository checks and browser suites. Rehearse reverting the changed rows and restarting the ownership-aware v4 release. Record the results, duration and release owner. Stop if restoration, content review or any required check fails.

### 5. Release B — coordinated v5 switch and cleanup

- [ ] Rehearse a stale browser tab saving a v4 board after cutover. Both formats use board version 1. Give v5 writes an explicit client contract marker and reject stale or missing markers before mutation, including queued retries. Test reload and resume. Keep old server processes and development sync clients disconnected from production, including during rollback.
- [ ] Freeze writes, pause deployments and stop old sync jobs. Capture and verify a fresh backup and inventory. Rerun dry-run against that snapshot. Apply the rehearsed transaction, then deploy the matching v5 backend and frontend together. Check both languages, board restoration, assignments, progress and a restart before reopening writes.
- [ ] Verify before-images and after-images by key for every changed translation and state row, including timestamps. Restore only if current values still match the expected after-images. Stop on conflicting writes. Keep the v4 startup sync disabled until the restored content matches the rollback build.
- [ ] On failure before reopening, roll back the transaction or restore the exact changed rows under the freeze and redeploy release A. Keep class ownership intact. After reopening, preserve new writes and fix forward. If restoration is unavoidable, reconcile post-backup writes on a new copy before switching over.
- [ ] Once stable, follow section 15D to remove v4 runtime code, `rich`, legacy stage routes, duplicate stories and demo switches. Keep rollback artifacts outside the runtime. Recheck the production build and restart. Track teacher publishing, teacher translations and paid AI as separate work.

## 20. Hackathon readiness: everything in place before the real AI provider (2026-12-20)

Goal: when a real model is connected, it is the only thing that changes. Before that, the code, the database, Git and the deployed demo must already run the whole flow with the mock provider: a teacher generates a unit, reviews it, saves it, publishes it, assigns it to their class, and a student plays all four stages. The four converted units play in Hebrew and Arabic; a unit a teacher makes plays in the language it was written in. The team decided to use the current Supabase project (`uzqhvcmexrfgzkeggygg`), not a separate demo project.

This section narrows section 19 for the hackathon. Release A (class ownership) happens in full and first. Then the four existing units are converted to the final generic v5 templates (decision D1), together with the saved boards and the v5 deploy, as release B with the checks of section 19 phase 3 that apply to eight rows and three boards. Generated units are added as new v5 rows with their own IDs.

**Out of scope here:** the QueenB chat (another teammate owns it), and connecting the real provider itself (listed at the end as the next step).

### Rules for the whole plan

- Nothing writes to the live database before gate 1.
- Every gate needs a recorded result, not an assumption.
- Only one server version runs against the database at a time. The old v4 container runs ready-content sync at startup and can overwrite rows.
- Do not run `data:reset` or `db:seed:demo` against this project.

### Decisions

- [x] **D1. The four existing units move to the final generic v5 templates (decided 2026-12-20).** `stranger`, `bully`, `share` and `feed` are replaced in the database by the eight reviewed documents in `backend/content/<he|ar>/v5-units/` (step 9a). No v4 read path is kept. Rejected: keeping the units in v4 beside generated v5 units (two formats in the runtime), and the full section 19 release B with a restored-copy rehearsal (not possible before 23/12/2026).
- [x] **D2. The three saved `stranger` boards (decided 2026-12-20: reset).** All three are team boards (A3), so the board that would lose its cards is reset. That is almost certainly the old browser player `49f1722b-a951-4754-bbe2-9625f38564ad`, which has no login, and its cards are from an older case version. The C6 dry run names the board: if it names another, stop and decide again. The decisions file holds `{ "stranger/<player id>": "reset" }` for that board only, beside the backup. The original rows are in the A2 backup and the A3 export. The current converter keeps the first two (5 of 5 cards with both links, 4 of 4 cards) and drops all four cards of the third. Find whose boards they are (A3). If they are team test accounts, a written decision may reset the third. If a student made it, keep the original and leave that board unconverted until a reviewed mapping exists. No silent reset.

- [x] **D3. A teacher publishes their own unit and assigns it to their own class (decided 2026-12-20).** Following Malka's class units page (PR #32): its list of units to assign also holds the teacher's own published units, and the same endpoint assigns them. Publishing makes a draft read-only, in one step with edits, so an edit and a publish cannot both succeed. A student sees a teacher's unit only once it is published and assigned to their class, in the language it was written in. No shared library, no approval by anyone else, and no translation of teacher units yet. Rejected for now: ending the demo at the teacher's preview (the generated unit would never reach a student).

### A. Protect the database (Adi, before any write)

- [x] A1. In the Render dashboard, record the service branch, automatic deploy setting, live commit, instance count and the project in `DATABASE_URL`. Record whether Render uses `uzqhvcmexrfgzkeggygg`. Pause automatic deploys until phase D.
  - Recorded 2026-12-20: service `beesafe` (Blueprint managed, free plan, 1 instance), branch `main`, automatic deploy "On Commit", live commit `937007f`. `DATABASE_URL` is the transaction pooler of `uzqhvcmexrfgzkeggygg`. Environment names match `render.yaml`, with no `UNITS_V5`. Automatic deploys paused the same day: merges to `main` deploy only by Manual Deploy until phase D ends.
- [x] A2. Take a manual Supabase backup, or a `pg_dump` of `public` and `private`. Record the time. Keep it outside Git.
  - Done 2026-12-20 at 19:52 (Israel time): `pg_dump` 17 custom format of `public` and `private` (13 tables) through the session pooler, plus a data-only dump of `auth`. Kept on Adi's computer, outside Git and OneDrive. Not yet restored anywhere.
- [x] A3. Export the three `stranger` rows of `stage_state` to a restricted file outside Git, and record whether each belongs to a team test account or a student (for D2). Export the eight current `unit_translations` rows the same way, as their before-images.
  - Exported 2026-12-20 at 19:58 to two CSV files beside the A2 backup. Three `stranger` boards: one old browser player from before logins (no role, no login, saved 17/12, so no one can open it) and two active seeded accounts, a teacher and a student (saved 19/12). The eight translations are version 4 and approved; the Arabic rows were updated on 18/12, with PR #29. Adi confirmed the same day that all three are team accounts: the teacher and student were created by the demo seed in the same second.
- [ ] A4. In Supabase, close public sign-up and raise the login rate limit. Confirm the project is not paused.
  - Not a blocker (Adi's decision, 2026-12-20): no later step depends on it. Accounts are made with the admin API (`seed-demo.ts`) and login uses `signInWithPassword`, so closing sign-up breaks neither. Do it before the demo: every login reaches Supabase Auth from the Render server, one IP address, so the per-IP sign-in limit applies to all users together.

**Gate 1:** A1 to A3 recorded. Without A2, stop.

### B. Code (no database writes)

- [x] B1. A PostgreSQL read path for approved v5 units, with tests for both languages and for missing or invalid records. Done: `postgres-ready-units-v5.ts`. Version 4 rows are skipped with one warning, and a broken, mixed or unfaithful unit is left out and reported.
- [x] B2. Teacher drafts survive a restart, stay private and reject stale edits. Done: the v5 server saves them through `PostgresUnitsV5Repository`, checked across three server starts in `container-v5-postgres.test.ts`.
- [x] B3. A production v5 container on PostgreSQL with the old ready-content sync off. A test proves a restart cannot overwrite a v5 row. In production it does not start unless all eight reviewed documents are in the database, approved and version 5 (fixed after review, 2026-12-20); elsewhere it names the missing ones. Done: `createV5Container`, started with `UNITS_V5=true` and `DATA_STORE=supabase`. The live container refuses `UNITS_V5`, so its version 4 sync cannot run on a converted database. Build the client with `VITE_UNITS_V5_DEMO=1`.
- [x] B4. The provider switch. A server setting chooses the mock or the model provider. The model provider needs a key, a model name and a moderator from server environment variables. If any is missing, the server starts with generation refused, never with a half-configured provider. The mock stays the default. Done: `generation/setup.ts` chooses from `GENERATION_PROVIDER`, `GENERATION_MODEL`, `GENERATION_API_KEY` and `GENERATION_MODERATOR`, and vendors and moderators are registered in `generation/plugins.ts` (empty: connecting the real provider adds one entry each). Anything missing answers 503 `generation_unavailable` and is logged without the key.
- [x] B5. The unit conversion tool, with a dry run and a transactional apply. It reads the eight documents, validates each with `parseUnitV5` and each language pair with `translationProblemsV5`, compares the current rows with the reviewed v4 originals (stop on drift), matches rows by unit ID and language, and refuses missing, duplicate or unexpected input. It runs on one transaction-bound connection, locks and rechecks the rows, writes the eight payloads and versions, and keeps a before-image of each. A second run on identical v5 data changes nothing. Done: `backend/scripts/convert-units-v5.ts` (`plan`, `apply`, `revert`, with `--target` required for writes). Fixed after review (2026-12-20): the plan converts a row only if it is version 4 and holds exactly the reviewed v4 document, as the live server's content sync writes it from `backend/content` (`v4Baseline`); any other row stops the plan and is named. If rows differ, the live server most likely runs an older commit: compare before converting. A plan and a before-image record the whole database identity without the password (protocol, user, host, port, database). On Supabase's shared pooler the user, `postgres.<project ref>`, tells projects apart. `apply` and `revert` refuse any other database, and `--target` is the project ref (`uzqhvcmexrfgzkeggygg`), not the host.
- [x] B6. The saved-board write step for `backend/scripts/migrate-saved-boards.ts`, in the same transaction as B5. It writes only boards the converter migrated without loss, follows D2 for the rest, and compares each original value before writing. Each written board opens in the real game reader in both languages. Done: `backend/scripts/convert-boards-v5.ts`, called by `convert-units-v5.ts` in the same transaction. The plan and the before-image include the boards; `revert` restores them, timestamps included. Boards and documents are compared by content and by revision (`updated_at`), so a save of the same content still counts as a change. The apply stops if anything was saved after the plan. The conversion writes its documents and boards with one timestamp, and `revert` refuses if any of them was saved after it. D2 goes in a decisions file passed to `plan` with `--decisions`: `{ "stranger/<player id>": "keep" }` or `"reset"`. Without a decision, a board that would lose cards stops the plan. The tests check that a converted board holds only clues of the v5 case. Opening it in the real game is part of B9.
- [x] B7. An importer regression test: a board whose card IDs are all unmapped keeps its original value and blocks unless D2 recorded a reset. Done: `backend/test/content/convert-boards-v5.test.ts`, the "B7" tests, including "keep", "reset", an unreadable board, and a decision for a board that does not exist.
- [x] B8. A client contract marker on v5 board saves, so a browser tab still running the v4 build cannot save a v4 board after the switch (both formats use board version 1). Done: the v5 build sends `units: "v5"` with each save. A v5 server refuses a save without it, and the live server refuses a save with any marker. Any wrong or missing marker gets 409 `client_outdated` ("reload it"), never 400; the board itself is still checked strictly. Tests: `backend/test/routes/stage-state-client.routes.test.ts` and `frontend/src/api/progress-client-marker.test.ts`.
- [x] B9. `npm run check` passes, then the browser flow in both languages at 1280 and 390, against PostgreSQL rather than the memory demo. Browser flow done (2026-12-20): `npm run test:e2e:rehearsal` runs the whole v5 browser suite against `backend/scripts/rehearsal-login.ts`. That is the UNITS_V5 server on PostgreSQL (PGlite in memory, no install, no Docker), after the real conversion of the version 4 units and of saved boards. The tests of `e2e/rehearsal-tests/` open a board saved in the old card IDs, in Hebrew and Arabic at 1280 and 390, as the student left it. The whole `npm run check` passed in CI on PR #35 (commit `f464346`, 2026-12-20), with the three browser suites: live, v5 and rehearsal. On Windows it crashes its workers, so locally its parts are run one by one. Not covered here, and left for phase E: the network connection to a real PostgreSQL, and Supabase sign-in.

- [x] B10. D3 in the code. Done: `POST /api/units/:unitId/publish` `{ revision }` (owner only, 404 otherwise; already published 409 `unit_published`; a stale revision 409 `unit_changed`). Both repositories publish in one guarded step, and a published unit is read-only. On the class units page, `readyUnits` also lists the teacher's own published units, and assigning checks `isAssignable(teacher, unit)`. A student's list and reads include assigned teacher units, with progress and saved boards as for any unit. Tests: the repository contract on memory and PGlite (including a simultaneous edit and publish), `backend/test/routes/publish-assign-v5.routes.test.ts`, and `e2e/rehearsal-tests/teacher-unit.spec.ts`, where on Postgres a unit made with the mock is published, assigned and opened by the student from the map. The client has `publishUnitV5` and `usePublishUnitV5` (`frontend/src/api/units.ts`). Open, for the owner of the unit editor: a "publish" button after saving, and pointing the creation page's assign step (still `DEMO_CLASSES`) at the real classes, or hiding it.

### C. Migration history and class ownership (Adi runs, with reviewed commands)

- [x] C1. Complete the migration history rehearsal checklist in section 19: the initial migration rename, the fixture constant and the `docs/plan.md` link in one commit, and the three storage files under their exact ledger names. Done 2026-12-20 in the code. The dry run of C2 checks that Supabase sees only the ownership migration pending.
- [x] C2. Run `supabase migration list` and a dry run. Record the CLI version, the target option and both lists.
  - Done 2026-12-20 on commit `9359826`: Supabase CLI 3.7.0 through `npx`, target `--db-url` with the session pooler (port 5432) of `uzqhvcmexrfgzkeggygg`. The list shows the seven migrations from `20261214212554` to `20261217150000` on both sides, and `20261219120000` local only. The dry run would push only `20261219120000_class_ownership.sql`. CLI 4 removes `--db-url`; its replacement is `--remote=<db-url>`.
- [x] C3. Run the guard query from `20261219120000_class_ownership.sql` read-only. Expect zero rows.
  - Done 2026-12-20: zero rows. Gate 2 passed.

**Gate 2:** the dry run shows only `20261219120000_class_ownership` pending, and the guard returns zero rows. Anything else blocks.

- [x] C4. Apply the ownership migration and deploy the ownership-aware build in the same window. Create no class in between.
  - Done 2026-12-20: PR #35 merged as `a3f7530` with automatic deploys paused, `supabase db push --db-url` (CLI 3.7.0, session pooler) applied only `20261219120000_class_ownership.sql`, and a manual deploy of `a3f7530` went live at 20:56 (Israel time). Read-only checks after it: one class, none without an owner, `classes_owner_fkey`, `players_id_role_key` and `classes_owner_idx` present, and the ledger matches all eight migrations.
- [x] C5. Verify section 17 step 6: owners, constraints, index, ledger entry, private-schema privileges. The owner sees the class page and another teacher sees nothing.
  - Done 2026-12-20 on the live site: owner, constraints, index and ledger as recorded in C4. The demo teacher sees her class "Demo" and its units page; the demo student, signed in separately, finished stage 1 of `stranger`, and the teacher's progress shows 1 of 4. Not checked live: a second teacher seeing nothing (no second teacher account in the demo; covered by the ownership tests).

### C2. Convert the four units (after C5)

- [x] C6. Run the B5 and B6 dry runs read-only against the live database. Review the report: eight translations, the three boards and what D2 says for each. Stop on any other difference.
  - Done 2026-12-20 at 21:13 (Israel time), against `a3f7530`'s database: 8 translations to convert, 0 problems. Saved boards: the demo teacher's and student's need no change (their card IDs are the same in v5), and the board of the old browser player `49f1722b` is reset as D2 decided (4 cards dropped). The plan and before-image are beside the backup.
- [x] C7. Freeze writes and stop the ownership-aware v4 instance, because its startup sync rewrites v4 content. Take a fresh backup.
  - Done 2026-12-20 without stopping the instance (no visitors that evening; the apply's revision checks stop on any write after the plan): fresh backup at 21:16 (`public` and `private` 62 KB, `auth` 12 KB), then a new plan, the same as C6.
- [x] C8. Apply the conversion in one transaction and verify the expected keys and counts before commit. Deploy the v5 build immediately after.
  - Done 2026-12-20. The first apply stopped with nothing written ("The translation bully/ar was not written"): the `postgres` client turns a `$1::timestamptz` parameter into a JavaScript Date, which keeps milliseconds, and Postgres keeps microseconds, so the revision check could not match. PGlite passes text unchanged, so the tests missed it. Fixed by sending times as `$1::text::timestamptz` in both scripts (the reset and `revert` too), with a test, and checked on the live database in a rolled-back transaction. The second apply wrote 8 translations and reset 1 board. Render then got `UNITS_V5=true` and `VITE_UNITS_V5_DEMO=1` and redeployed `a3f7530` (live at 21:23).
- [x] C9. Check all four units in both languages, the converted boards, assignments, progress and a server restart before reopening writes.
  - Done 2026-12-20: all eight translations version 5 and approved, the two demo boards unchanged. The demo student, on the v5 client, finished stage 2 of `stranger` and the teacher's progress went from 1 to 2 of 4 (a v4 client's save would have been refused); stage 3 opens in Arabic. After a restart of the service at 21:43, all eight are still version 5. Seen, for later: the v5 build shows a "demo view, sample content" label in the stage header, and the student's XP showed 0.

**Gate 3:** C9 passes. Passed 2026-12-20. Otherwise restore the before-images and redeploy the ownership-aware v4 build (see rollback).

### D. Git

- [x] G1. Tag the current `main` as the rollback point before anything from this section merges. Done 2026-12-20: tag `v4-before-ownership` on `937007f`.
- [x] G2. Open a pull request from `codex/integrate-teacher-v5`. Malka reviews the ownership parts and Shira the Time Machine parts. No one approves their own work. Done: draft PR #35 (2026-12-20), CI green.
- [x] G3. Merge only with automatic deploys paused (A1), so the merge cannot deploy before C4 or C8. Done 2026-12-20: PR #35 merged as `a3f7530`, and no deploy started until the manual one of C4. The ownership-aware v4 build used in C4 is pinned separately (section 19, release A).

### E. Deployed demo, still with the mock

- [ ] E1. Stop the old instance before starting the new build. One instance only, because the generation limits live in one server's memory.
- [ ] E2. Record the deployed commit and the environment variables set (names only, never values).
- [ ] E3. Run the full flow on the deployed site with the mock at 1280 and 390: generate, review, save, preview, publish, assign to a class, and a student plays all four stages. The converted units in Hebrew and Arabic.
- [ ] E4. Confirm the four converted units open in both languages, and each saved `stranger` board is in the state D2 recorded.

**Gate 4, ready for the provider:** E3 and E4 pass on the deployed site.

### Rollback

- Ownership failed before the build served traffic: section 17 step 8, undo SQL and ledger repair.
- Conversion failed before writes reopened: roll back the open transaction, or restore the eight translation rows and the changed boards from their before-images if current values still match the expected after-images. Redeploy the ownership-aware v4 build. Class ownership stays.
- Never start a v4 build on a converted database without running `revert` first. The v4 server rewrites the ready-made units from its v4 files every time it starts (`sync-ready-content.ts`), but it leaves the converted boards in the new card IDs, so students' boards would no longer match their units. So the v4 instance stays stopped from the C2 apply until the v5 build serves, Render's auto-deploy is paused, and a rollback to v4 runs `revert` before the v4 build starts.
- After writes reopened: fix forward. Restore the A2 or C7 backup only after reconciling the writes made since it was taken.
- After the hackathon, follow section 15D to remove the v4 runtime code.

### Next step after gate 4: connecting the real provider

Not part of this section, listed so nothing is forgotten: choose the provider and model with a spend cap, write its transport, choose and build the first moderator (the service refuses a real provider without one), run the evaluation set (`topics-2026-12`) with native readers rating each language, set the key in Render, and approve one generated unit in advance as the demo fallback. To turn generation off at any point, remove the key: the service refuses and the mock or the fallback unit is used.

| Owner  | Items                                     |
| ------ | ----------------------------------------- |
| Adi    | D2 with the team, A, C, C2, G1, G3, E1–E2 |
| Claude | B1–B9, commands for C and C2              |
| Malka  | Review of the ownership parts in G2       |
| Shira  | Review of the Time Machine parts, E3      |
