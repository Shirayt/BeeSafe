# BeeSafe

A Hebrew (right-to-left) learning site about online safety. Students play five stages with QueenB, and teachers get a demo dashboard. It is plain HTML, CSS and JavaScript: no build step, and nothing to install to run it.

## Run it

Open `index.html`, or serve the folder:

```
python -m http.server 8000
```

Then go to http://localhost:8000.

## Folders

| Folder                    | What is in it                                                                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `index.html`              | The student map, where the site starts                                                                                      |
| `pages/student/`          | The closet and the five stages                                                                                              |
| `pages/teacher/`          | Dashboard, unit creation and educator feed                                                                                  |
| `css/shared/`             | `base`, `student`, `teacher`, `effects` (confetti) and `theme` (colours and fonts)                                          |
| `css/pages/`, `js/pages/` | One file per page, named after the page (`map` belongs to `index.html`). Stage 3's code and styles are all in its HTML file |
| `js/content/`             | All the learning content: stories, messages, explanations and QueenB's lines, listed below                                  |
| `js/shared/`              | Code used by several pages, listed below                                                                                    |
| `assets/`                 | Fonts, images and the three.js library                                                                                      |
| `tests/`                  | Automatic tests, run with `npm test`                                                                                        |
| `scripts/`                | Node scripts for development: running the site's scripts in Node, and writing `docs/`                                       |
| `docs/`                   | `unit-template.md`, every field of the unit template. Written by `npm run docs`; do not edit it by hand                     |

## Shared scripts

| File                | Job                                                                                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `utils.js`          | Small helpers every page uses, such as finding elements, escaping text, shuffling, saved data, messages, XP, confetti and connecting to Claude (`Utils`)                                                                                                                                         |
| `json-schema.js`    | A small JSON Schema checker for the keywords the unit template uses (`JsonSchema`)                                                                                                                                                                                                               |
| `unit-template.js`  | The unit template: its JSON Schema, one part per game, its version number and the steps that convert older units (`UnitTemplate`)                                                                                                                                                                |
| `units.js`          | Combines the ready-made units with the ones a teacher created (`SQU`), and checks units against the template. `curId()` gives the active one, chosen with `selectUnit()`, and "stranger" when none is chosen. Saves units, feed posts and what stages keep for each unit. Also the stage helpers |
| `sound.js`          | Sounds and the mute button in the stages (`Sound`)                                                                                                                                                                                                                                               |
| `three-helpers.js`  | Materials, shapes and the 3D QueenB for stage 2 (`Models3D`)                                                                                                                                                                                                                                     |
| `stage-progress.js` | Saves the best XP when a stage ends (`StageProgress.saveXp` saves XP earned after that), fills in the next-stage button, adds the link to the map and shows unlocked items                                                                                                                       |
| `queenb.js`         | Draws QueenB and holds her clothes                                                                                                                                                                                                                                                               |
| `page-text.js`      | Puts the texts from `js/content` into the page, for elements marked `data-text` or `data-text-list`                                                                                                                                                                                              |
| `buddy.js`          | The floating bee: hints and chat                                                                                                                                                                                                                                                                 |

Stage 1 has two more versions, `stage-1-generic` and `stage-1-feed`. They are used only when a different unit is active.

## Changing the content

Each file in `js/content/` holds only text and data, and starts with a comment (in Hebrew) that explains its fields. Change the text between the quotes, save, and reload the page. No game code has to be touched.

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

Every unit except "stranger" is written in one fixed template, so any topic plays in all five stages. The template is written once, as a [JSON Schema](https://json-schema.org/) in `js/shared/unit-template.js`, and everything else reads it: the check, the numbers the games use (`SQU.LIMITS`), the request to Claude on the unit creation page, and **[docs/unit-template.md](docs/unit-template.md), which lists every field, whether it is required, and its limits**. The demo units `bully`, `share` and `feed` are full examples. In short:

| Part | Stage                      | What is in it                                                                 |
| ---- | -------------------------- | ----------------------------------------------------------------------------- |
| —    | Whole unit                 | `title`, `summary`                                                            |
| `s1` | 1 · Investigation          | the case, and the `clues` found on the phone                                  |
| `s2` | 2 · Platform game          | `messages` to sort, red flags and safe ones; each red flag has its `sign`     |
| `s3` | 3 · Time machine           | `warnings` to stop in time, `tricky` messages, phone names and QueenB's story |
| `s4` | 4 · Bee squad              | the `friend`, the `scenario`, and `helpful` and `harmful` actions             |
| `s5` | 5 · Memory and certificate | `pairs` of a situation and a response, and `skills` for the certificate       |

- **Required** fields make the unit valid. `SQU.problems(unit)` lists what is missing or wrong. Each problem is an object: `path` is the exact place, `code` the kind of problem (one of `SQU.PROBLEM_CODES`), `params` the details, and `message` a Hebrew explanation for people, for example `{ path: 's4.helpful.0.text', code: 'too-long', params: { max: 40, length: 41 }, message: 'טקסט ארוך מדי (41 תווים, עד 40)' }`. Code decides by `code` and `path`, never by the text of `message`. A unit a teacher saved that does not pass is left out, with the reason in the browser console.
- **Optional** fields fall back to a general text in the stage's content file, under `otherUnits`. These texts never mention a particular topic, and in stage 4 they fit a friend who is a boy or a girl.
- **Versions.** Every unit has `templateVersion`. When a unit is read, `SQU.upgrade` runs the steps in `migrations` from its version to the current one; a unit without a version counts as version 1, the template before 2026-12-12. A unit from a newer version is left as it is and reported. Units without the stage 4 lists still do not pass, because those lists did not exist in version 1.
- The unit creation page asks Claude for the fields marked "Claude: yes" in the docs, with the counts in the template. It shows the teacher every text students will see, and does not continue to assigning until `SQU.problems` is empty. If Claude's unit has only problems the teacher can fix on that page (a missing, too long or unmatched text in a field the page shows), the unit is kept and those fields are marked; otherwise the closest ready unit is shown.
- **Lists** longer than the number the game uses are allowed; the games use the first items.
- **Length limits** apply where text sits in a fixed-size box: stage 4 actions, stage 5 card sides and certificate skills, measured on a 360px phone. Longer text is an error. The shorter lengths in the field descriptions are writing guidance.
- **Unknown fields** are errors, because a misspelled name is silently ignored by the games. `problems` suggests the closest name in `params.suggestion`, and the message for `s3.chatname` is `שדה לא מוכר, אולי chatName?`. A unit written by Claude goes through `SQU.withoutUnknownFields` first, so extra fields it adds are dropped rather than rejected.
- **Changing the template**: raise `VERSION` in `js/shared/unit-template.js`, add a step to `migrations` that converts a unit from the previous version, then run `npm run docs` and `npm run check`. The tests check that every version has a step and that the docs are up to date.

"stranger" is the exception: its content is much richer than the template, so it is in the stage files, and only its `s4` follows the template. To add a unit, add an object to `Content.units` in `units.js` and run `npm test`. Students choose a unit under "more units" on the map. A teacher can also open one from "play" after creating it, or from "try as a student" in the educator feed. The site plays one unit at a time; the choice is saved in the browser, and a unit that no longer exists or is no longer valid falls back to "stranger".

Button labels, short system messages, level layouts and drawings are part of the interface, so they stay in the page or in `js/pages/`. The stories and lessons on the opening and end screens are in the content files: the page marks where each one goes with `data-text`, and `page-text.js` fills it in. The content files are scripts and not JSON because browsers block loading JSON when a page is opened from disk.

## Stages and games

The stages are listed once, in order, in `Content.stages` (`js/content/units.js`). Each entry has a `key` (where its content sits in a unit, `s1`), a `gameId` (which game it is, `evidence`), its `page` in `pages/student/`, and the `name`, `game` and `goal` shown to people. The map, the next-stage buttons, the certificate, the teacher dashboard, the unit creation page and the unit template are all built from this list, so none of them writes "5 stages" or a stage's page by hand. `SQU` adds `n` (the stage number) to each entry, and helpers: `STAGE_COUNT`, `isLastStage(n)`, `nextStage(n)` and `stageOfKey('s2')`.

A game owns its parts, found by its `gameId`: its block in `games` in `js/shared/unit-template.js`, and its entry in `GAME_VIEWS` in `js/pages/create-unit.js` (colour, what Claude is doing, the count and the review HTML). Both files stop with an error that names the game if a stage has no part there, and `tests/stages.test.mjs` checks that every stage has a unique key and game id, a page that exists, its part in the template, and a QueenB line on the map.

**Adding a game** (the same in every unit):

1. Make the page: `pages/student/stage-N.html`, its CSS, its script in `js/pages/` and its content in `js/content/` (see Adding a page). Load `stage-progress.js` with `data-stage` set to the stage's number, and mark its next-stage button `data-next-stage`.
2. Add its block to `games` in `js/shared/unit-template.js`, and its entry to `GAME_VIEWS` in `js/pages/create-unit.js`.
3. Add the stage to `Content.stages`, and a line for it to `mapLines` in `js/content/queenb-lines.js`.
4. Every unit now needs the new part, so raise the template `VERSION` with a migration (see Changing the template), add the part to the ready units, then run `npm run docs` and `npm run check`.

**Known limits**, and what to do when they matter:

- **Every unit has the same stages.** A unit with fewer stages or other games needs a new template version in which each unit lists its own stages, and the pages read that list from the unit instead of `Content.stages`.
- **The order is fixed by number in three places.** Progress is saved by stage number (`prog[unit][n]`), each stage page states its number (`data-stage` on `stage-progress.js`, which `buddy.js` also reads), and stage 3's next-stage button is a written link in its own file. Reordering stages needs all three updated, and a step that converts saved progress.
- **Some stage texts are kept by stage number**, such as QueenB's openings and hints in `js/content/queenb-lines.js`, and `stage` in the stage 5 pairs (`1`–`4`).
- **Each game appears once.** A game's page reads its part of the unit by its key (`stage-2.js` reads `UNIT.s2`), so the key stays with the game when stages move, but one game cannot be used for two stages. The tests require unique game ids.
- **Some texts say "five stages" in words**: the certificate in `stage-5.html`, the introduction in `create-unit.html`, and `educator-feed.html`. Rewrite them when the number changes.

## Development

The code checks need [Node.js](https://nodejs.org/) 24 or a supported 20 or 22 release. Install them once with `npm ci`, then:

| Command            | What it does                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run check`    | Checks formatting, lints and runs the tests. Run it before every commit |
| `npm test`         | Runs the tests in `tests/` (Node's built-in test runner)                |
| `npm run docs`     | Writes `docs/unit-template.md` from the unit template                   |
| `npm run format`   | Formats every file with Prettier                                        |
| `npm run lint:fix` | Fixes the ESLint problems that can be fixed automatically               |

For testing, add `?tune` to the address of stage 2 or 4. It opens helpers such as `window.__bee` in the browser console. In stage 3, `window.__tm` is always available.

## Stage 3

`pages/student/stage-3.html` holds its own styles and code, kept close to how its author sent it, so `npm run check` skips it. Its texts are in `js/content/stage-3.js`. Changes made since then, which a new version from the author must keep:

- Links to the shared scripts, the theme and stage 4. Since 2026-12-12 also `json-schema.js` and `unit-template.js`, before `units.js`.
- The opening text describes the "עצור" game.
- The texts are read from `js/content/stage-3.js`, and content left from an earlier version of the game was removed.
- With a unit in the template, the warnings, tricky messages, phone names, QueenB's story and the end line come from the unit's `s3` (the block after "ההודעות"), and the opening alerts use the name of the first screen.
- The microphone is off until the player turns it on, and turns off at the end, on another tab, or after an error.

It loads the Secular One and VT323 fonts from Google, and can use the microphone to hear the word "עצור". The player chooses this on the opening screen. The browser then asks for permission and may send the voice to an outside service (Chrome uses Google) to turn it into text.

## Adding a page

1. Put the HTML in `pages/student/` or `pages/teacher/`.
2. Link the CSS in this order: `base`, then `student` or `teacher`, then `theme`, then the page's own file. A page with confetti also links `effects` before `theme`. Stage 1 is the exception: it links only `effects`, its own file, then `theme`.
3. Load `utils.js` first, then the content files the page uses (always `units.js`, and `queenb-lines.js` on student pages), then the shared scripts (`json-schema.js` and `unit-template.js` before `units.js`), then the page's own script. A stage also needs `sound.js`, and `stage-progress.js` goes last.
4. Take what you need at the top of the page's script, for example `const { $, esc } = Utils;`. Add a helper to `js/shared/` only when a second page needs it.
5. Put learning content in `js/content/`, in a file with the same name as the page, and read it with `Content.<name>`.

Progress is saved in the browser's `localStorage`, so it stays on one device. Pages do not use `localStorage` themselves: units, feed posts and the chosen unit are saved through `SQU` in `js/shared/units.js` (`saveUnit`, `publish`, `readFeed`/`saveFeed`, `selectUnit`), which is the one place to change when saving moves to a server. A stage that saves more than its score saves it for the active unit with `SQU.saveForUnit(key, value)` and reads it with `SQU.readForUnit(key)`; add the key to `STAGE_STORAGE_KEYS` in `js/pages/map.js` so that resetting a unit clears it, for that unit only. Before units could be switched, stages 1 and 2 saved under `sqCaseConnectionsV3` and `sqW`; those values belong to "stranger" and move to `sqCase` and `sqWorlds` the next time the stage saves.
