# Plan: four games, without the memory game

Temporary: this file is deleted in the last commit of the work. Nothing here is built yet. The decisions it needs are in [section 8](#8-decisions-needed).

**The goal.** Delete stage 5 (`memory`, the unit's `s5`), so every unit has 4 stages: phone investigation, The Bee Kingdom, the time machine and the swarm. These are already stages 1–4 today, so nothing is renumbered.

## 1. What was found that shapes the plan

1. **A saved stage 5 score would stop the server.** The stage numbers the server accepts come from `STAGES` (`backend/src/schemas/records.ts`), and the whole data file is checked when it opens. One old row with `stage: 5` is then a `DataFileError`. I checked this against the schema: a stage that is not in `STAGES` is refused. So old rows need a step that removes them (section 4).
2. **"Unit finished" has two different meanings today.** The map says finished when every stage has a score. The certificate count, and the 5 closet items it opens, look only at the last stage (`score.stage === STAGE_COUNT`, `frontend/src/queenb/unlock.ts`). If only the number changes, a player who did stage 4 alone gets a certificate. Every stage can be opened by its address, so this can really happen.
3. **The certificate's content is inside the part being deleted.** Its four skills are `s5.skills` in a unit and `memory.skills` in the client's content, and the XP it prints is the XP of stage 5. Both need a new source (sections 3 and 5).
4. **The server has no "unit finished" rule and no rewards.** It stores the best XP per stage. Total XP, certificates and open items are all worked out in the client from the scores.

## 2. Everything that depends on stage 5

"Follows" means the code reads `STAGES` or `STAGE_COUNT`, so it is right without an edit, and only its tests change.

### Shared

| What             | Where                                                    | What changes                                                                                                                                                  |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The stage list   | `src/stages.ts`                                          | The `s5` line goes. `STAGE_COUNT`, `StageNumber`, `StageKey` and `GameId` follow, and TypeScript then marks most of the rest                                  |
| Template         | `src/unit/schema.ts`                                     | `VERSION` 4, `games.memory` and `pairSide` go, `skills` moves to the unit (section 3). The description of `rich` names old files (`stage-5.js`): corrected    |
| Limits           | `src/unit/limits.ts`                                     | `pairs` and `maxLength.pairSide` go. `skills` and `maxLength.skill` are read from the new place                                                               |
| Upgrade step     | `src/unit/migrations.ts`                                 | Step 4                                                                                                                                                        |
| Generated files  | `src/unit/unit.generated.ts`, `docs/unit-template.md`    | Written by `npm run generate`                                                                                                                                 |
| Generator's text | `scripts/unit-docs.ts`                                   | "all five stages", and a comment that uses `s5.skills[]` as its example                                                                                       |
| Tests            | `test/unit/{schema,problems,parse-unit,upgrade}.test.ts` | Version 4, the limits, the example for Claude, the skills' path; new tests of step 4                                                                          |
| Test data        | `test/fixtures/broken-units.ts`, `old-units.ts`          | The breaks of `s5.pairs` go, those of the skills move, "no stage 5" becomes "no stage 4". The version 1 unit gets an `s5` again, since real old units had one |

### Backend

| What              | Where                                                                                             | What changes                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Ready-made units  | `content/he/units.json`                                                                           | All 4 units to version 4. `bully`, `share` and `feed` lose `s5` (6 pairs each) and keep their skills, under `skills` |
| Data file         | `src/repositories/local/local-data.ts`, `file-store.ts`                                           | Format 2, with a step from format 1 (section 4)                                                                      |
| Score addresses   | `src/schemas/records.ts`, `requests.ts`                                                           | Follows: `PUT /me/scores/:unitId/5` becomes a 400                                                                    |
| Scoring, progress | `src/services/progress.service.ts`, `local-scores.repository.ts`                                  | Nothing: they know no stage number                                                                                   |
| Saved units       | `local-units.repository.ts`, `units.service.ts`                                                   | Nothing: both already upgrade a unit (section 3)                                                                     |
| Reset script      | `scripts/reset-data.ts`                                                                           | Nothing: it deletes the whole file                                                                                   |
| Feed posts        | `content/he/feed-posts.json`                                                                      | Nothing: no post mentions the game                                                                                   |
| Tests             | `test/repositories/stores.test.ts`, `local-repositories.test.ts`, `test/routes/me.routes.test.ts` | New: a format 1 file with stage 5 rows opens, a version 3 unit with `s5` is read upgraded. Stage 5 joins the 400s    |

### Frontend

| What                   | Where                                                                                   | What changes                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| The game               | `pages/stage/memory/`                                                                   | Deleted. `CertificateSection.tsx`, `certificate.ts` and the certificate's CSS move out first (section 5)                                    |
| Which page plays what  | `pages/stage/stage-pages.ts`, `StageRoute.tsx`                                          | The `memory` page goes. `/units/x/stages/5` becomes the not-found page                                                                      |
| The map's path         | `pages/map/StagePath.tsx`                                                               | Follows: four rows. The cup icon is drawn on the last stage, so it would move to the swarm game: section 5                                  |
| Unit card, other units | `pages/map/UnitCard.tsx`, `OtherUnits.tsx`, `units-on-map.ts`                           | Follows. Needs the old rows gone, or the bar would show 5 of 4                                                                              |
| Headers                | `StageHeader.tsx`, `ProgressDots.tsx`                                                   | Follows ("stage 2 of 4"). A comment names stage 5. The `done` prop stays: the time machine uses it                                          |
| End of a stage         | `pages/stage/kit/EndLinks.tsx`                                                          | After the last stage there is no link today. It gets the link to the certificate                                                            |
| Creating a unit        | `pages/teacher/create-unit/game-texts.ts`, `game-views.tsx`, `create-unit.css`          | The `memory` cases, its view and `.pairs` go. The skills stay editable, in a new place (section 3). The number of stages to approve follows |
| Dashboard              | `dashboard/demo-class.ts`                                                               | Follows, through its cap. The leftovers of a fifth stage (`BASE_XP`, the spread) go. The sample numbers change: see below                   |
| Dashboard, the rest    | `SideCards`, `StudentTable`, `StudentDrawer`, `CheerDialog`, `dashboard-state.ts`       | Follows. "Almost there" stays at 3 stages done, which is now exactly one before the end                                                     |
| QueenB's items         | `queenb/unlock.ts`, `items.ts`                                                          | The new rule (section 4). The items and their XP prices stay                                                                                |
| QueenB's lines         | `content/he/queenb.ts`                                                                  | Only the lines of stage 5 go: the fifth `mapLines`, `stageOpenings[5]`, `hints[5]` and `otherUnits.hints[5]`. No safety word or chat answer |
| Content                | `content/he/memory.ts`, `stages.ts`, `content.ts`, `types.ts`                           | The section and its types go, with the 8 pairs of `stranger`. The fifth stage's name goes                                                   |
| Interface texts        | `i18n/locales/he.json`                                                                  | `memory.*` and `createUnit.games.memory.*` go, except the certificate's. Texts that say "five" change (section 6)                           |
| CSS                    | `map.css`, `closet.css`, `create-unit.css`                                              | Only comments that say "five"                                                                                                               |
| Kept, used elsewhere   | `lib/download.ts`, `effects/confetti.ts`, `kit/LevelButtons.tsx`, `kit/use-stage-xp.ts` | Nothing                                                                                                                                     |
| Tests                  | The tests that name a stage count, and `test/student-api.ts`                            | Numbers and fixtures. The memory tests go; the certificate's tests move with it                                                             |

The dashboard's sample class after the change: 6 of 29 finished (4 today) and an average of 54% (46% today). The 4 who had finished 5 stages get the XP of 4, so about 636 in place of 796.

### End-to-end tests

| What              | Where                       | What changes                                                        |
| ----------------- | --------------------------- | ------------------------------------------------------------------- |
| The memory game   | `tests/memory.spec.ts`      | Deleted. Its certificate half becomes `tests/certificate.spec.ts`   |
| Stage 4's end     | `tests/swarm.spec.ts`       | It goes on to stage 5 today; it will go on to the certificate       |
| Creating a unit   | `tests/create-unit.spec.ts` | Four stages to approve                                              |
| QueenB on a phone | `tests/buddy.spec.ts`       | `/stages/5` leaves the list of pages                                |
| Screens           | `support/scenarios.ts`      | `stage-5-*` go, and a `certificate` scenario comes, also on a phone |

## 3. The unit template

**A new version, 4, with an upgrade step.** Removing a required part changes what a valid unit is, and a field the template does not have is an error. Without a step, every unit a teacher saved would be refused for its `s5` and would vanish from her map.

**The schema.** `s5` goes. The four skills go up to the unit itself, as an optional `skills` with the same rules as today (exactly 4, up to 20 characters each, Claude is asked for them). They describe the whole unit, not a game.

**Step 4**, from version 3: move `s5.skills` to `skills` when it is there and `skills` is not, then delete `s5`. Like the other steps it never throws, also on a broken unit.

**Units already saved:**

| Unit                                   | What happens                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The ready-made ones (`units.json`)     | Rewritten to version 4 in the same commit. A test requires it                                                                                           |
| `stranger`, the rich unit              | Has no `s5`. It gets its four skills in `skills`, moved as they are from the client's content, so the certificate reads them in one way for every unit  |
| Ones a teacher created                 | Upgraded each time they are read, as today, also from versions 1 and 2. The row in the file is not rewritten. Her pairs no longer show; her skills stay |
| Sent by a page still open in version 3 | Upgraded by `UnitsService.create`, as today                                                                                                             |

**Where a teacher edits the skills.** Today they are at the end of stage 5's review. They move to the top of the review, under the unit's title and summary, with the same label ("על התעודה:"). Like those two, they have no approval button of their own.

**Generated by `npm run generate`:** `docs/unit-template.md` and `shared/src/unit/unit.generated.ts`.

## 4. Saved data

**There are no real players.** Data exists only in `backend/data/dev-data.json` on each developer's computer. The file on this computer has no scores at all. Supabase has no tables yet, so there is nothing to change there, and its `stage` column will be 1–4 from the start.

| Data                           | What happens                                                                                                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scores of stage 5              | Removed when the file is opened: the file's format goes from 1 to 2, with a step that drops them. This is what the comment on `format` asks for. The file is rewritten at the next save |
| XP from stage 5                | Goes with the score, since the total is the sum of the scores. That is up to 300 XP per unit                                                                                            |
| Closet items opened by that XP | Can lock again until the XP is earned in other stages. An item she already wears stays on                                                                                               |
| Certificates                   | Worked out again by the new rule: stages 1–4 done now counts, also without stage 5. Stage 5 alone no longer does                                                                        |
| Stage state (`case`, `worlds`) | Belongs to stages 1 and 2: no change                                                                                                                                                    |

**The new rule: a unit is finished when every one of its stages has a score.** It is written once, as one function in the client, and used by the certificate count, the items a certificate opens, the certificate itself and the map.

**What it costs:** code from before this change cannot open a format 2 file. Someone who goes back to an older branch needs `npm run data:reset` there.

## 5. The certificate

CLAUDE.md requires a certificate with the student's name. Today it appears once, at the end of the memory game, and the only way back to it is to play the game again. This is for you and Malka to decide.

What is the same in every option: the drawing itself, the name she types (not saved anywhere), the download as a PNG, the four skills. The printed XP becomes the unit's total in place of stage 5's. The seal says 4/4 by itself.

|               | A. At the end of stage 4                                                                                                                                                                      | B. A page of its own (recommended)                                                                                                   | C. On the map                                                                                                                 |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| What she sees | The swarm's end screen continues into the certificate                                                                                                                                         | `/units/:unitId/certificate`, opened from the end of stage 4 and from the map                                                        | A finished unit shows the certificate on the map, in a card or a dialog                                                       |
| Good          | Least to build, no new address                                                                                                                                                                | She can come back to it. The moment is its own. It does not depend on which game is last, so the order of the games can change later | No new address, and it is easy to find again                                                                                  |
| Cost          | The end screen is already long. The certificate's CSS styles every `canvas` and shares class names (`.done`) with the swarm, so it must be rewritten. Coming back means playing stage 4 again | A route with a guard (an unfinished unit goes back to the map), a page, its tests, about 4 short new texts, and a look from Malka    | The map is the first page that loads and the one Malka designs. The same CSS clash, and the drawing code must load separately |
| Work          | Small                                                                                                                                                                                         | Medium                                                                                                                               | Medium, and the most design                                                                                                   |

**With B, how the map leads to it:**

- **B1 (recommended): the cup at the end of the path.** After stage 4 comes a last stop with the cup: locked, then open when the unit is finished. The map keeps the look it has today, and the swarm game gets a normal play button. It is not a stage: it has no number and is not counted.
- **B2: a button in the unit's card** when the unit is finished. Less to build, but the cup then sits on stage 4.

QueenB's chat bee would not be on the certificate page. Putting her there needs a new kind of place in the chat, and the chat is not to be touched.

## 6. Hebrew texts

Approving this plan approves these texts. I will say so again before saving any text that differs from this list.

**Changed where they are**, one word each:

| Key                          | Today                       | New                         |
| ---------------------------- | --------------------------- | --------------------------- |
| `createUnit.form.lead`       | … יחידה שלמה: חמישה שלבים … | … יחידה שלמה: ארבעה שלבים … |
| `createUnit.templates.title` | חמש תבניות המשחק            | ארבע תבניות המשחק           |
| `educatorFeed.lead`          | … את חמשת אישורי הבדיקה …   | … את ארבעת אישורי הבדיקה …  |
| `educatorFeed.rules.checked` | … את חמשת אישורי הבדיקה.    | … את ארבעת אישורי הבדיקה.   |

**New, under `app.certificate`** (for option B; the last two only for B1):

| Key         | Text                                    | Where                                                             |
| ----------- | --------------------------------------- | ----------------------------------------------------------------- |
| `pageTitle` | BeeSafe · התעודה שלי                    | The browser tab                                                   |
| `open`      | לתעודה שלי                              | The link at the end of stage 4                                    |
| `lead`      | כתבי את השם שלך, והתעודה מוכנה.         | Above the name; the end of today's result line, without the pairs |
| `xp`        | צברה {{xp, number}} XP ביחידה           | On the certificate, in place of "בשלב הסיכום"                     |
| `name`      | התעודה שלי                              | The stop on the map                                               |
| `locked`    | התעודה נפתחת אחרי שמסיימים את כל השלבים | Pressing it too early                                             |

**Moved with no change:** the other texts of the certificate, from `memory.cert.*` to a section `certificate`, and the skills. In the template's docs, the description of `rich` becomes "התוכן המלא כתוב בקובצי המשחקים, ובתבנית יש רק s4".

## 7. The order of work

Each commit passes `npm run check` alone. I also run `npm run test:e2e` after each one, and look at the changed pages at 1280 and 390. You commit.

### Commit 1: one rule for a finished unit

With five stages still there: the rule of section 4 in one function, and the certificate count uses it.

- **Risk: low.** Tests that gave a certificate for stage 5 alone have to finish the other stages first, also in `memory.spec.ts`.
- Message: `Count a unit as finished when every stage is done`

### Commit 2: the certificate leaves the memory game

By your decision in section 5. For B: the page, its route and guard, the link after the last stage, the map's cup, the moved texts and tests. The memory game's end leads to it for now, and the skills are still read from `s5`.

- **Risk: medium.** This is the visible part. The certificate's CSS is taken out of `memory.css` and can lose a rule, so I compare screenshots of the certificate from before and after. The link must wait until the score is saved, or the guard would send her back to the map.
- Message: `Give the certificate a page of its own`

### Commit 3: the memory game is deleted

Everything in section 2 that is left, with template version 4 and data format 2.

- **It cannot be split.** The stage list, the template and the pages are tied by types, so half of it does not compile. The data step has to be here too: before this commit, stage 5 scores are valid data.
- **Risk: the highest.** An upgrade that loses a teacher's unit, or a data file that does not open. Tests cover both with real old shapes: units from versions 1, 2 and 3 with `s5`, and a format 1 file with stage 5 rows.
- I also search for what TypeScript cannot find: `s5`, `memory`, `five`, `חמש`, `חמישה`. The README's search misses `חמש`, which is one of the texts above.
- Message: `Remove the memory game, leaving four stages`

### Commit 4: the documents

`README.md` (the counts, the example files, `s1`–`s4`, the search words), `docs/architecture.md` (stage 1–4), `docs/todo.md` (the task is done), `docs/decisions.md` (the decisions of section 8) and the one paragraph in `CLAUDE.md` that says the code still has 5 stages. This file is deleted.

- **Risk: none for the app.**
- Message: `Describe the app with four games`

**A known risk for all of them:** `docs/todo.md` lists tests that sometimes fail with no change in the code. If one does, I report it with its output and do not hide it behind a retry.

## 8. Decisions needed

| #   | Question                                                                                 | Recommendation                                                                                                                                                |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Where does the certificate go: A, B or C? (with Malka)                                   | **B**, a page of its own                                                                                                                                      |
| 2   | With B, how does the map lead to it: B1 or B2? (with Malka)                              | **B1**, the cup at the end of the path                                                                                                                        |
| 3   | Do the certificate's skills stay part of a unit?                                         | **Yes**, as `skills` on the unit. The other way is four general skills for every unit: simpler, but it drops the ones written for `bully`, `share` and `feed` |
| 4   | Is a unit finished when all its stages are done?                                         | **Yes**                                                                                                                                                       |
| 5   | Are old stage 5 scores and their XP dropped?                                             | **Yes.** There are no real players, and keeping them means a stage that does not exist stays in the data                                                      |
| 6   | Does the map's "open every stage" switch also open the certificate, for showing the app? | **Yes**, for the demo on 23/12. The certificate already says it is a sample. Without it, the presenter has to finish all 4 games first                        |
| 7   | Are the Hebrew texts of section 6 approved?                                              | Please read them                                                                                                                                              |
| 8   | May I change that one paragraph in `CLAUDE.md`?                                          | **Yes**, only it: it will no longer be true                                                                                                                   |

## 9. What I would not do

- **Not a fifth game or a summary game.** It is "only if there is time" in CLAUDE.md. The 26 pairs stay in git history if it wants them.
- **Not units that choose their games or their order.** That is a later template version.
- **Not renumber or rename stages 1–4**, and not rename the swarm game to match CLAUDE.md's name for it.
- **Not change the closet's XP prices**, although there is less XP to earn in a unit. If items feel too slow to open, that is a change of its own.
- **Not save her name**, or fill it in from an account: there is no login yet.
- **Not redesign the certificate.** Its drawing moves as it is, with the colours written in it today.
- **Not touch QueenB's safety words, her chat answers or how the chat works.**
- **Not fix other things found on the way.** I report them.
