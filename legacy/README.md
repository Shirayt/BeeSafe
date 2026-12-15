# BeeSafe: the current site

This is the site as it is today, kept here while it is ported to React (`client/`) and a backend (`server/`): see [the plan](../docs/fullstack-plan.md) and [the repository README](../README.md). Every path below is inside `legacy/`, except `docs/`, which is at the repository root. A page is deleted from here when its React version is done.

A learning site about online safety, in Hebrew (right to left) and ready for other languages. Students play five stages with QueenB, and teachers get a demo dashboard. It is plain HTML, CSS and JavaScript: no build step, and nothing to install to run it.

## Run it

Open `index.html`, or serve the folder:

```
python -m http.server 8000
```

Then go to http://localhost:8000.

## Folders

| Folder                    | What is in it                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `index.html`              | The student map, where the site starts                                                                             |
| `pages/student/`          | The closet and the five stages                                                                                     |
| `pages/teacher/`          | Dashboard, unit creation and educator feed                                                                         |
| `css/shared/`             | `base`, `student`, `teacher`, `effects` (confetti) and `theme` (colours and fonts)                                 |
| `css/pages/`, `js/pages/` | One file per page, named after the page (`map` belongs to `index.html`). The HTML has no code or styles of its own |
| `locales/`                | The interface texts, one file per language (`he.js`). See Languages                                                |
| `js/content/he/`          | All the learning content in Hebrew: stories, messages, explanations and QueenB's lines, listed below               |
| `js/shared/`              | Code used by several pages, listed below                                                                           |
| `assets/`                 | Fonts, images, and in `assets/vendor/` the three.js and i18next libraries                                          |
| `tests/`                  | Automatic tests, run with `npm test`                                                                               |
| `scripts/`                | Node scripts for development: running the site's scripts in Node, and writing `../docs/`                           |
| `../docs/`                | `unit-template.md`, every field of the unit template. Written by `npm run generate`; do not edit it by hand        |

## Shared scripts

| File                | Job                                                                                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `i18n.js`           | Chooses the language and sets up i18next: `I18n.t`, `I18n.tHtml`, `I18n.formatDate`, `formatNumber`, `formatList`, `I18n.compare` / `I18n.matches` (sorting and search), `I18n.dir` and `I18n.arrows`. See Languages                                                                             |
| `content.js`        | Holds the learning content by language: `Content.add(lang, section, data)`, and `Content.<section>` in the active language                                                                                                                                                                       |
| `utils.js`          | Small helpers every page uses, such as finding elements, escaping text, shuffling, saved data, messages, XP, confetti and connecting to Claude (`Utils`)                                                                                                                                         |
| `json-schema.js`    | A small JSON Schema checker for the keywords the unit template uses (`JsonSchema`)                                                                                                                                                                                                               |
| `unit-template.js`  | The unit template: its JSON Schema, one part per game, its version number and the steps that convert older units (`UnitTemplate`)                                                                                                                                                                |
| `units.js`          | Combines the ready-made units with the ones a teacher created (`SQU`), and checks units against the template. `curId()` gives the active one, chosen with `selectUnit()`, and "stranger" when none is chosen. Saves units, feed posts and what stages keep for each unit. Also the stage helpers |
| `sound.js`          | Sounds, and the mute state behind the top bar's mute button (`Sound`)                                                                                                                                                                                                                            |
| `three-helpers.js`  | Materials, shapes and the 3D QueenB for stage 2 (`Models3D`)                                                                                                                                                                                                                                     |
| `stage-progress.js` | Saves the best XP when a stage ends (`StageProgress.saveXp` saves XP earned after that), fills in the next-stage button, adds the link to the map and shows unlocked items                                                                                                                       |
| `queenb.js`         | Draws QueenB and holds her clothes                                                                                                                                                                                                                                                               |
| `page-text.js`      | Puts the texts into the page: interface texts for elements marked `data-i18n` (and `data-i18n-placeholder`, `-title`, `-aria-label`, `-alt`), content for `data-text` or `data-text-list`, and in a stage the stage's texts and progress dots (`data-stage-text`, `data-stage-path`)             |
| `stage-route.js`    | In a stage that has another page for template units (stage 1), moves to the page the active unit plays on                                                                                                                                                                                        |
| `stage-header.js`   | The stages' top bar, `<stage-header>`: the link to the map, unit name, stage and goal, progress dots, XP (`#xp`) and mute button (`#snd`). See Adding a game                                                                                                                                     |
| `buddy.js`          | The floating bee: hints and chat                                                                                                                                                                                                                                                                 |

Stage 1 has two more versions, `stage-1-generic` and `stage-1-feed`, for units in the template. Which page a unit plays is data, `templatePages` on the stage in `Content.stages`, read by `SQU.stagePage(n)`; the map links straight to it, and `stage-route.js` moves an old link to the right page.

## Changing the content

Each file in `js/content/he/` holds only text and data, and starts with a comment (in Hebrew) that explains its fields. Change the text between the quotes, save, and reload the page. No game code has to be touched. Each file registers its part with `Content.add('he', 'stage2', {...})`, and the pages read it as `Content.stage2`.

| File                                    | What is in it                                                                                               |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `units.js`                              | The ready-made units, the stage list (`Content.stages`) and the topic suggestions on the unit creation page |
| `stage-1.js` to `stage-5.js`            | The content of each stage for the main unit, "stranger", including the opening and end screens              |
| `stage-1-generic.js`, `stage-1-feed.js` | The content of the two other versions of stage 1                                                            |
| `queenb-lines.js`                       | Everything QueenB says: greetings, hints, chat answers and safety replies                                   |
| `dashboard.js`, `educator-feed.js`      | Made-up demo data for the teacher pages, and the sample lesson on the dashboard                             |

- Keep names such as `key`, `clue` and `id` as they are. They connect items to each other, and some are saved in the browser.
- For an apostrophe inside single quotes, write `\'`, or put the text in double quotes.
- Run `npm run check` afterwards. It finds a missing quote or comma.

## The unit template

Every unit except "stranger" is written in one fixed template, so any topic plays in all five stages. The template is written once, as a [JSON Schema](https://json-schema.org/) in `js/shared/unit-template.js`, and everything else reads it: the check, the numbers the games use (`SQU.LIMITS`), the request to Claude on the unit creation page, and **[docs/unit-template.md](../docs/unit-template.md), which lists every field, whether it is required, and its limits**. The demo units `bully`, `share` and `feed` are full examples. In short:

| Part | Stage                      | What is in it                                                                 |
| ---- | -------------------------- | ----------------------------------------------------------------------------- |
| —    | Whole unit                 | `title`, `summary`                                                            |
| `s1` | 1 · Investigation          | the case, and the `clues` found on the phone                                  |
| `s2` | 2 · Platform game          | `messages` to sort, red flags and safe ones; each red flag has its `sign`     |
| `s3` | 3 · Time machine           | `warnings` to stop in time, `tricky` messages, phone names and QueenB's story |
| `s4` | 4 · Bee squad              | the `friend`, the `scenario`, and `helpful` and `harmful` actions             |
| `s5` | 5 · Memory and certificate | `pairs` of a situation and a response, and `skills` for the certificate       |

- **Required** fields make the unit valid. `SQU.problems(unit)` lists what is missing or wrong. Each problem is an object: `path` is the exact place, `code` the kind of problem (one of `SQU.PROBLEM_CODES`), `params` the details, and `message` an explanation for people, in the language of the site (from `unitProblems` in `locales/`), for example `{ path: 's4.helpful.0.text', code: 'too-long', params: { max: 40, length: 41 }, message: 'טקסט ארוך מדי (41 תווים, עד 40)' }`. Code decides by `code` and `path`, never by the text of `message`. A unit a teacher saved that does not pass is left out, with the reason in the browser console.
- **Optional** fields fall back to a general text in the stage's content file, under `otherUnits`. These texts never mention a particular topic, and in stage 4 they fit a friend who is a boy or a girl.
- **Versions.** Every unit has `templateVersion`. When a unit is read, `SQU.upgrade` runs the steps in `migrations` from its version to the current one; a unit without a version counts as version 1, the template before 2026-12-12. A unit from a newer version is left as it is and reported. Units without the stage 4 lists still do not pass, because those lists did not exist in version 1. Version 3 (2026-12-13) added `lang`, the language the unit is written in; units from before are Hebrew and get `lang: 'he'`.
- The unit creation page asks Claude for the fields marked "Claude: yes" in the docs, with the counts in the template. It shows the teacher every text students will see, and does not continue to assigning until `SQU.problems` is empty. If Claude's unit has only problems the teacher can fix on that page (a missing, too long or unmatched text in a field the page shows), the unit is kept and those fields are marked; otherwise the closest ready unit is shown.
- **Lists** longer than the number the game uses are allowed; the games use the first items.
- **Length limits** apply where text sits in a fixed-size box: stage 4 actions, stage 5 card sides and certificate skills, measured on a 360px phone. Longer text is an error. The shorter lengths in the field descriptions are writing guidance.
- **Unknown fields** are errors, because a misspelled name is silently ignored by the games. `problems` suggests the closest name in `params.suggestion`, and the message for `s3.chatname` is `שדה לא מוכר, אולי chatName?`. A unit written by Claude goes through `SQU.withoutUnknownFields` first, so extra fields it adds are dropped rather than rejected.
- **Changing the template**: raise `VERSION` in `js/shared/unit-template.js`, add a step to `migrations` that converts a unit from the previous version, make the same change in `../shared/src/unit/` (the template of the new code), then run `npm run generate` and `npm run check`. The tests check that every version has a step, that the docs are up to date, and (`shared/test/legacy-parity.test.ts`) that the two templates are the same.

"stranger" is the exception: its content is much richer than the template, so it is in the stage files, and only its `s4` follows the template. To add a unit, add an object to `Content.units` in `js/content/he/units.js`, with `lang: 'he'`, add the same unit to `../server/content/he/units.json` (the new server's copy), and run `npm run check`; a test fails while the two differ. The sample posts of the educator feed are also in both places (`js/content/he/educator-feed.js` and `../server/content/he/feed-posts.json`). Students choose a unit under "more units" on the map. A teacher can also open one from "play" after creating it, or from "try as a student" in the educator feed. The site plays one unit at a time; the choice is saved in the browser, and a unit that no longer exists or is no longer valid falls back to "stranger".

Button labels and system messages are interface texts, in `locales/`. Level layouts and drawings stay in `js/pages/`. The stories and lessons on the opening and end screens are in the content files: the page marks where each one goes with `data-text`, and `page-text.js` fills it in. The content and locale files are scripts and not JSON because browsers block loading JSON when a page is opened from disk.

## Stages and games

The stages are listed once, in order, in `Content.stages` (`js/content/he/units.js`). Each entry has a `key` (where its content sits in a unit, `s1`), a `gameId` (which game it is, `evidence`), its `page` in `pages/student/`, and the `name`, `game` and `goal` shown to people. The map, the next-stage buttons, the certificate, the teacher dashboard, the unit creation page and the unit template are all built from this list, so none of them writes "5 stages" or a stage's page by hand. `SQU` adds `n` (the stage number) to each entry, and helpers: `STAGE_COUNT`, `isLastStage(n)`, `nextStage(n)`, `stageOfKey('s2')` and `stagePage(n)` (the page the active unit plays, see `templatePages`).

A game owns its parts, found by its `gameId`: its block in `games` in `js/shared/unit-template.js`, and its entry in `GAME_VIEWS` in `js/pages/create-unit.js` (colour, what Claude is doing, the count and the review HTML). Both files stop with an error that names the game if a stage has no part there, and `tests/stages.test.mjs` checks that every stage has a unique key and game id, a page that exists, its part in the template, and a QueenB line on the map.

**Adding a game** (the same in every unit):

1. Make the page: `pages/student/stage-N.html`, its CSS, its script in `js/pages/` and its content in `js/content/` (see Adding a page). Put the stage's number on the page once, as `<html data-stage="N">`. For the top bar write `<stage-header></stage-header>`, link `css/shared/stage-header.css` just before the page's own CSS, and load `js/shared/stage-header.js` before `page-text.js`. `with-stage-name` adds a line with the stage's name, and elements put inside it (an extra button) go next to the mute button. To change how the bar looks in one stage, override its rules in the page's own CSS, in the same selectors (stages 3 and 4 do). Elsewhere, use `data-stage-text` (`of`, `goal`, `name`, `completed`) for the stage's texts, so `page-text.js` fills them from the stage list. Load `stage-progress.js`, and mark its next-stage button `data-next-stage`.
2. Add its block to `games` in `js/shared/unit-template.js`, and its entry to `GAME_VIEWS` in `js/pages/create-unit.js`.
3. Add the stage to `Content.stages`, and a line for it to `mapLines` in `js/content/he/queenb-lines.js`.
4. Every unit now needs the new part, so raise the template `VERSION` with a migration (see Changing the template), add the part to the ready units, then run `npm run generate` and `npm run check`.

**Known limits**, and what to do when they matter:

- **Every unit has the same stages.** A unit with fewer stages or other games needs a new template version in which each unit lists its own stages, and the pages read that list from the unit instead of `Content.stages`.
- **The order is fixed by number in three places.** Progress is saved by stage number (`prog[unit][n]`), each stage page states its number (`<html data-stage>`), and some texts are kept by stage number (next item). Reordering stages needs all three updated, and a step that converts saved progress.
- **Some stage texts are kept by stage number**, such as QueenB's openings and hints in `js/content/he/queenb-lines.js`, and `stage` in the stage 5 pairs (`1`–`4`).
- **Each game appears once.** A game's page reads its part of the unit by its key (`stage-2.js` reads `UNIT.s2`), so the key stays with the game when stages move, but one game cannot be used for two stages. The tests require unique game ids.
- **Some texts say "five stages" in words**, in `locales/he.js`: `createUnit.form.lead`, `createUnit.templates.title`, `educatorFeed.lead`, `educatorFeed.rules.checked` and `stage5.cert.subtitle`. Rewrite them when the number changes.

## Languages

The site is in Hebrew, and every text comes from a file per language, so adding a language means adding files, not changing code. It uses [i18next](https://www.i18next.com/) (in `assets/vendor/`, MIT), started in `js/shared/i18n.js`. The plan and the decisions behind it are in `docs/language-support-plan.md`.

**Two kinds of text:**

| Kind             | Where                | Read with                                                              |
| ---------------- | -------------------- | ---------------------------------------------------------------------- |
| Interface texts  | `locales/<lang>.js`  | `data-i18n="map.title"` in the HTML, `I18n.t('map.title')` in a script |
| Learning content | `js/content/<lang>/` | `Content.stage2...`, and `data-text` in the HTML                       |

A unit a teacher creates is content too, written in one language: its `lang` field says which. The map lists the units in the language of the site, or the Hebrew ones when there are none.

**Choosing the language**, in order: `?lang=` in the address (kept for the next pages), the language chosen before, the browser's languages, then Hebrew. The page's `<html lang dir>` is set from it.

**Adding a text:**

1. Add a key to `locales/he.js`, in the section of the page (`stage2.map.play`) or in `common` when several pages use it.
2. In the HTML: `<button data-i18n="stage2.map.play"></button>`. For an attribute: `data-i18n-placeholder`, `data-i18n-title`, `data-i18n-aria-label` or `data-i18n-alt`. Values go in `data-i18n-options='{"count": 5}'`.
3. In a script: `I18n.t('stage2.map.play')`, with `esc()` around it when it goes into `innerHTML`.
4. Run `npm run check`.

**Rules for texts:**

- **Whole sentences with values**, never sentences glued together from pieces: `'{{done}} מתוך {{total}} שלבים'` with `I18n.t(key, { done, total })`. Word order changes between languages.
- **Plurals** by `count`, with a key per form: `days_one`, `days_two`, `days_other` (Hebrew has a form for two). `I18n.t('common.stats.days', { count: n })` picks the form.
- **Tags**: a text is plain text. When a word in a sentence must be bold, the key ends in `Html` and is read with `I18n.tHtml`, which escapes the values. Only `b`, `strong`, `i`, `em`, `small` and `br` are allowed.
- **A written key**: always `I18n.t('a.b')`, never a key built at run time, so the checks can find it. Choose between two keys with two calls.
- **Dates, numbers, percentages and lists** go through `I18n.formatDate`, `formatNumber` and `formatList` (Intl), never by hand; inside a text, `{{xp, number}}` formats the value. Sorting text uses `I18n.compare` (Intl.Collator) and search uses `I18n.matches`, which ignores case, niqqud and Unicode form. A date from `<input type="date">` is read with `timeZone: 'UTC'`.
- **Prompts to Claude** are texts too (`createUnit.prompt`, `dashboard.lesson.prompt`, `buddy.prompt`). Each language asks Claude to write in that language.

**Direction.** Hebrew is right to left; other languages may not be. So:

- CSS uses logical properties (`margin-inline-start`, `inset-inline-end`, `padding-inline`, `text-align: start`). A rule that is truly fixed to one side (centering with `left: 50%`, a decoration, a switch) is marked `/* כיוון קבוע */`. `tests/css-direction.test.mjs` fails on an unmarked one.
- Transforms and shadows that follow the reading direction multiply by `--to-end` (`base.css`: `1` left to right, `-1` right to left). An icon that points forward gets the class `icon-forward`.
- Arrows that point along the reading direction come from `I18n.arrows` (`next`, `back`, `nextTriangle`, `backTriangle`, `nextKey`, `backKey`). `‹ ›` and `« »` turn around by themselves. Game controls that move left and right in the game world stay as they are.
- Canvas text uses `ctx.direction = I18n.dir`, and a layout that has a start side mirrors (see the certificate in `stage-5.js`).
- Text fields take their direction from what is typed (`unicode-bidi: plaintext` in `base.css`), so an English name on a Hebrew page is not shown as `!Noa`. Not `dir="auto"`: in Chrome an empty field with it turns left to right.
- **A part in another language than the page** (content not translated yet, a Hebrew unit on an English page) is marked with its own `lang` and `dir`, so screen readers read it in its language and it is written in its direction. `data-text` and the map's unit cards do it by themselves. Content a script shows: `I18n.markLang(element, Content.langOf('stage2'))`, or `I18n.langAttrs(lang)` inside built HTML; for a unit, its `lang`.

**Adding a language** (for example English):

1. Copy `locales/he.js` to `locales/en.js`, change `Locales.he` to `Locales.en`, and translate the values. Keep the keys and the `{{values}}`; the plural forms are those of the language (`_one` and `_other` in English).
2. Load it in every page after `locales/he.js`. Hebrew stays as the fallback for any missing text.
3. Copy the content files you translate to `js/content/en/`, with `Content.add('en', ...)`, and load them after the Hebrew ones. A part that is not translated stays in Hebrew, whole, so a story never mixes two languages. If a part stays in Hebrew, mark where scripts show it (see Direction above); `data-text` is marked already.
4. Check every page with `?lang=en`, and run `npm run check`. The tests check that the new file has the same keys and values as Hebrew.

**The test language.** Open any page with `?lang=en-XA`. Every Hebrew text becomes Latin letters in brackets, about 30% longer, left to right: `[mh dvrš avţk hyvm~~~~]`. Text that stays in Hebrew is not translatable yet, text cut off or overflowing will be cut in a longer language, and a layout that does not mirror has a physical rule left. Go back with `?lang=he`.

**What keeps it this way**, in `npm run check`:

- ESLint rule `beesafe/no-hardcoded-text` (`eslint-rules/` at the root of the repository): no Hebrew in a string in `js/pages/` or `js/shared/`. Comments are fine.
- `tests/i18n-guard.test.mjs`: every key used exists in Hebrew, every Hebrew key is used, `t()` gets a written key, every language has the same keys and values as Hebrew, tags only in `…Html` keys, and no Hebrew written in the HTML (comments are fine).
- `tests/i18n.test.mjs` and `tests/content.test.mjs`: choosing the language, plurals, escaping, the test language, and content by language.

## Development

The code checks need [Node.js](https://nodejs.org/) 24 (or 22.22 and later). Install them once with `npm ci` at the repository root, then run these there:

| Command                       | What it does                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run check`               | Checks formatting, lints, checks types and runs every test in the repository. Run it before every commit |
| `npm test -w @beesafe/legacy` | Runs only the tests in `tests/` (Node's built-in test runner)                                            |
| `npm run generate`            | Writes `docs/unit-template.md` and the unit's TypeScript types from the template in `shared/`            |
| `npm run format`              | Formats every file with Prettier                                                                         |
| `npm run lint:fix`            | Fixes the ESLint problems that can be fixed automatically                                                |

For testing, add `?tune` to the address of stage 2, 3 or 4. It opens helpers in the browser console: `window.__bee` in stage 2, `window.__tm` in stage 3 and `window.__squad` in stage 4.

## Stage 3

Stage 3 came from its author as one HTML file with its styles and code inside. Since 2026-12-13 it is split like every other page: `css/pages/stage-3.css` and `js/pages/stage-3.js`, formatted, linted and tested with the rest (`git config blame.ignoreRevsFile .git-blame-ignore-revs` keeps the formatting commit out of `git blame`). Its texts are in `js/content/he/stage-3.js` and `locales/he.js` (section `stage3`). A new version from the author goes into these files, and keeps what changed since it was sent:

- It loads the shared scripts like the other stages (see Adding a page), and uses `Utils`, `Sound` (one mute button for every sound) and `data-unit-heading`.
- Its interface texts come from `locales/he.js`: `data-i18n` in the HTML and `I18n.t` in its script. The next-stage button uses `data-next-stage`, the day names come from `Intl`, and the microphone listens in the language set in its content file (`speechLang`, next to `stopWords`). The two texts its CSS shows (`content:`) are read from attributes the script fills.
- The opening text describes the "עצור" game, and content left from an earlier version of the game was removed.
- With a unit in the template, the warnings, tricky messages, phone names, QueenB's story and the end line come from the unit's `s3` (the block after "ההודעות"), and the opening alerts and the phone's first name use the name of the first screen.
- The microphone is off until the player turns it on, and turns off at the end, on another tab, or after an error.
- Its fonts (Secular One, VT323 and Rubik's Latin letters) are in `assets/fonts/`, declared at the top of its CSS.

It can use the microphone to hear the word "עצור". The player chooses this on the opening screen. The browser then asks for permission and may send the voice to an outside service (Chrome uses Google) to turn it into text.

## Adding a page

1. Put the HTML in `pages/student/` or `pages/teacher/`.
2. At the top of `<head>`, load `assets/vendor/i18next.min.js`, `locales/he.js`, `js/shared/i18n.js` and `js/shared/content.js`, in this order, so the language and direction are set before anything is drawn.
3. Link the CSS in this order: `base`, then `student` or `teacher`, then `theme`, then the page's own file. A page with confetti also links `effects` before `theme`. Stage 1 is the exception: it links only `effects`, its own file, then `theme`. A stage links `stage-header` just before its own file.
4. Load `utils.js` first, then the content files the page uses from `js/content/he/` (always `units.js`, and `queenb-lines.js` on student pages), then the shared scripts (`json-schema.js` and `unit-template.js` before `units.js`), then `page-text.js`, then the page's own script. A stage also needs `sound.js`, and `stage-progress.js` goes last.
5. The page's script runs in its own scope, like every script in `js/`: `(() => { 'use strict'; ... })();`, so nothing it declares becomes a global. Take what you need at the top, for example `const { $, esc } = Utils;`. Add a helper to `js/shared/` only when a second page needs it.
6. Write no text in the HTML or the script: put interface texts in `locales/he.js` and mark the element with `data-i18n`, or call `I18n.t` (see Languages). Put learning content in `js/content/he/`, in a file with the same name as the page, registered with `Content.add('he', '<name>', {...})`, and read it with `Content.<name>`.
7. Keep code and styles out of the HTML: no `<script>` without `src`, no `<style>`, no `style=` and no `onclick=`-style attributes; the script adds its listeners. Fonts, scripts and styles are files in the site, never links to another server, so it works offline. `tests/html-guard.test.mjs` checks this; it is also what lets the site use a strict Content Security Policy later. One exception: the phone images in stage 1 load from the public `phone-images` bucket of the beesafe Supabase project (`imageUrl` in `js/shared/utils.js`), so without a network the stage runs without them.

Progress is saved in the browser's `localStorage`, so it stays on one device. Pages do not use `localStorage` themselves: units, feed posts and the chosen unit are saved through `SQU` in `js/shared/units.js` (`saveUnit`, `publish`, `readFeed`/`saveFeed`, `selectUnit`), which is the one place to change when saving moves to a server. A stage that saves more than its score saves it for the active unit with `SQU.saveForUnit(key, value)` and reads it with `SQU.readForUnit(key)`; add the key to `STAGE_STORAGE_KEYS` in `js/pages/map.js` so that resetting a unit clears it, for that unit only. Before units could be switched, stages 1 and 2 saved under `sqCaseConnectionsV3` and `sqW`; those values belong to "stranger" and move to `sqCase` and `sqWorlds` the next time the stage saves.
