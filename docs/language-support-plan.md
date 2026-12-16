# Plan: language support

Status: done (2026-12-13) on the site as it was then, in plain JavaScript, and carried over to the React app. This file is kept for its decisions; the files it names are at the git tag `old-site`. How it works now: [README](../README.md), "Texts and languages". What changed from this plan along the way: "Decided along the way", below.

## Goal

Make BeeSafe ready for more than one language, following common industry practice: every text a user sees comes from a file for its language, the page direction follows the language, and content is tagged with its language. Hebrew users see no difference.

## Decisions

| Question      | Decision                                                                                                     | Why                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Languages now | Hebrew, plus a pseudo-language for checking (`en-XA`). A real second language comes later, with a translator | Internationalize first, localize later; pseudo-localization is the standard way to find what was missed |
| Library       | [i18next](https://www.i18next.com/) 27.2.12 (MIT), its browser build in `assets/vendor/`                     | The most used translation library for plain JavaScript; uses the Unicode (CLDR) plural rules            |
| Stage 3       | Its texts move too, with Shira's approval, as the last step                                                  | No user-facing text stays in the code                                                                   |
| Units         | Every unit has a language tag (`lang`, BCP 47, e.g. `he`). The map shows the units in the active language    | Content is tagged with its language and shown in the user's language                                    |

## How it will work

Two kinds of text, kept apart because they are translated and managed differently:

|            | Interface text                                         | Learning content                           |
| ---------- | ------------------------------------------------------ | ------------------------------------------ |
| Examples   | buttons, messages, labels, errors                      | stories, chat messages, clues, units       |
| Where      | `locales/he.js`, one file per language                 | `js/content/he/`, one folder per language  |
| Read with  | `t('map.reset')`, `t('createUnit.classes', { count })` | `Content.stage2…`, as today                |
| In HTML    | `<button data-i18n="map.reset"></button>`              | `data-text="stage1.brief.title"`, as today |
| If missing | the Hebrew text, and an error in the console           | the Hebrew section                         |
| Later      | stays in the code                                      | moves to Supabase                          |

Files are scripts (`.js`), not JSON, because browsers block loading JSON from a page opened from disk; the content files already work this way.

### Choosing the language

`js/shared/i18n.js` runs at the top of every page, before it draws:

1. The language comes from `?lang=` in the address (for testing), then the saved choice (`sqLang`), then the browser's languages, then Hebrew.
2. Only supported languages are used; anything else becomes Hebrew.
3. It sets `<html lang>` and `<html dir>` (`rtl` or `ltr`) and starts i18next synchronously (`initAsync: false`).

There is no language menu for students until a real second language exists.

### Rules for texts

- **Keys** describe the meaning, not the words: `createUnit.assign.success`, not `createUnit.assigned29students`. Sections per page, plus `common` for texts used on several pages.
- **Values** with `{{name}}`, never by joining strings: `t('map.unitOf', { n, total })`, not `'יחידה ' + n`. Word order differs between languages.
- **Plurals** with `count` (`_one`, `_two`, `_other`), never `n === 1 ? … : …`.
- **Dates and numbers** with `Intl.DateTimeFormat` and `Intl.NumberFormat` in the active language, never `d.getDate() + '.' + …`.
- **No HTML in texts.** A text is plain text. Where a page builds HTML, it escapes the text with `esc()`, as it does today. i18next's own escaping is off (`escapeValue: false`) so text is never escaped twice.
- **Feminine address stays** in Hebrew (the students are girls); each language's translator chooses its own grammar. i18next's `context` can add other forms later if needed.
- **Comments stay in Hebrew** (project convention). The template's field descriptions in `unit-template.js` are developer documentation and stay; the texts from it that teachers see move to the message file.

## Steps

Every step ends the same way: `npm run check` passes, the Hebrew screenshots match the ones from before the change, and the step is one commit (step 3 is one commit per area). Nothing moves to the next step until the one before is done.

### Step 0: starting point

- [x] The project is in git and on GitHub.
- [x] Take screenshots of every page in Hebrew (the 12 pages, and stages 1–5 for each unit) with the headless Chrome script used before. These are the "before" pictures for the visual comparison. The script stays outside the project, as agreed (Playwright comes later).

### Step 1: foundation

Commit: `i18n: add i18next and language selection`

1. **Library.** Add `assets/vendor/i18next.min.js` (27.2.12, browser build) and `assets/vendor/i18next.LICENSE`, the same way `three.min.js` is stored.
2. **Message file.** `locales/he.js`, with `window.Locales.he` holding one section per page plus `common`. It starts almost empty.
3. **`js/shared/i18n.js`.**
   - Chooses the language: `?lang=` → saved `sqLang` → browser languages → `he`. Anything not supported becomes `he`.
   - Sets `<html lang>` and `<html dir>`.
   - Starts i18next synchronously (`initAsync: false`, `fallbackLng: 'he'`, `escapeValue: false`), and reports a missing text with `console.error`.
   - Gives the pages `I18n.t()`, `I18n.lang`, `I18n.dir`, `I18n.formatDate()` and `I18n.formatNumber()`.
4. **Pseudo-language `en-XA`.** Built in `i18n.js` from the Hebrew texts when `?lang=en-XA`. Every letter becomes a Latin look-alike, the text is wrapped in `⟦ ⟧` and made about 30% longer, and the page becomes left-to-right. There is no file to maintain, and any Hebrew left on the page is a text that was missed.
5. **`data-i18n` in HTML.**
   - `page-text.js` fills `data-i18n="key"` (text) and `data-i18n-placeholder`, `data-i18n-title` and `data-i18n-aria-label` (attributes).
   - `page-text.js` is added to the 5 pages that don't load it yet: index, closet, and the 3 teacher pages.
6. **Every page loads, in this order:** `i18next.min.js` → `locales/he.js` → `i18n.js`, at the top, before `utils.js`. Add `I18n`, `i18next` and `Locales` to the ESLint globals and to the test loader.
7. **Tests** (`tests/i18n.test.mjs`):
   - the order the language is chosen in;
   - an unsupported language becomes Hebrew;
   - `dir` for `he` and `en-XA`;
   - Hebrew plurals (one, two, many);
   - a missing key falls back to Hebrew and logs an error;
   - the pseudo-language has no Hebrew letters.

Done when: every page looks exactly as before, and `?lang=en-XA` turns pages left-to-right with no errors.

### Step 2: guard tests

Commit: `i18n: add guard tests for hard-coded text`

`tests/i18n-guard.test.mjs`:

1. **Every key used exists.** Every key in `t('…')` and `data-i18n="…"` is in `locales/he.js`.
2. **Every language matches Hebrew.** Every language has the same keys and the same `{{values}}` as Hebrew (this matters once there is a second language).
3. **No Hebrew in the code.** No Hebrew letters in `js/pages/`, `js/shared/` and the HTML, apart from comments, `locales/` and `js/content/`.

Test 3 uses an **allow-list** (`tests/i18n-baseline.json`) of the files that still have Hebrew. It fails if a new file gets Hebrew, and also if a listed file no longer has any, so the list can only get shorter. This keeps `npm run check` passing during the move, and the list shows what is left. The move is finished when the list is empty.

### Step 3: move the interface text

One commit per area, e.g. `i18n: move map and closet text`. In each area:

- Replace every text with `t('section.key')` in JavaScript, or `data-i18n` in HTML, and add it to `locales/he.js`.
- Fix the joined strings and `n === 1 ? …` plurals in the same lines, using `{{values}}` and `count`.
- Remove the files from the allow-list.
- Check: `npm run check`, the screenshots in Hebrew, and the pages in `en-XA`.

| #   | Area                       | Files                                                                                                                                |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 3.1 | Shared scripts             | `utils.js`, `stage-progress.js`, `buddy.js`, `queenb.js`, `sound.js`, `units.js`, and the texts teachers see from `unit-template.js` |
| 3.2 | Map and closet             | `index.html`, `map.js`, `closet.html`, `closet.js`                                                                                   |
| 3.3 | Stage 1 (3 versions)       | `stage-1*.html`, `stage-1*.js`                                                                                                       |
| 3.4 | Stages 2, 4 and 5          | the HTML and JS of each; the certificate text that stage 5 draws on the canvas                                                       |
| 3.5 | Teacher pages              | `create-unit`, `dashboard`, `educator-feed` (HTML and JS)                                                                            |
| 3.6 | Stage 3 (Shira's approval) | `stage-3.html` (its inline script). Only the texts change, nothing else in the file                                                  |

### Step 4: learning content per language

Commit: `i18n: content per language`

1. Move `js/content/*.js` to `js/content/he/`, and update the `<script>` paths in the pages.
2. Content files register their section with the language: `Content.add('he', 'stage2', {…})` in place of `Content.stage2 = {…}`.
3. `Content.stage2` returns the active language's section, or the Hebrew one if that language doesn't have it. The fallback is per whole section, so a story never mixes two languages. Nothing that reads `Content` has to change.
4. Tests: a section in another language is used when there is one, a missing one falls back to Hebrew, and `data-text` still works.

### Step 5: units get a language

Commit: `i18n: language tag on units (template v3)`

1. `unit-template.js`: `VERSION` 3 adds a required `lang` field (a BCP 47 tag, e.g. `he`). The upgrade from 2 to 3 sets `lang: 'he'`, so units already saved in the browser keep working.
2. The built-in units in `js/content/units.js` get `lang: 'he'`.
3. `units.js`: the map lists the units in the active language. If there are none, it shows the Hebrew ones.
4. `create-unit.js` saves the teacher's language and tells Claude in which language to write the unit.
5. Regenerate `docs/unit-template.md` with `scripts/unit-template-docs.mjs`.
6. Tests: the upgrade from v2, `lang` is required, and the filtering by language.

### Step 6: direction and formats

Commit: `i18n: Intl formats, canvas direction, logical CSS`

1. **Dates and numbers:** replace the `getDate()…` code in `create-unit`, `dashboard`, `educator-feed`, `map` and `stage-5` with `I18n.formatDate()` / `I18n.formatNumber()`.
2. **Canvas:** `ctx.direction = 'rtl'` in `stage-4.js` (2 places) and `stage-5.js` becomes `I18n.dir`.
3. **CSS:** turn `left` / `right`, `margin-left`, `padding-right`, `text-align: left` and similar into `inset-inline-start`, `margin-inline-end`, `text-align: start` and so on, wherever the side depends on reading direction. Decorations whose place doesn't depend on reading direction stay as they are, marked with a `/* כיוון קבוע */` comment.
4. **Test:** flags new physical left/right rules in CSS that aren't marked.

### Step 7: documentation

Commit: `docs: how to add text and languages`

1. README: how to add a text, how to add a language, the rules for texts, and the new files.
2. This plan: status "done", with anything that was decided along the way.

## Decided along the way

What the implementation changed or added to the plan above, and why:

| Topic                        | Decided                                                                                                                                                                                                                                                                                                                                | Why                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Guard for Hebrew in the code | Two ratchets instead of one allow-list file: an ESLint rule (`beesafe/no-hardcoded-text`, with ESLint's bulk suppressions while moving, now empty and removed) for `js/pages/` and `js/shared/`, and a count of Hebrew lines per HTML file (lowered as pages moved; removed once stage 3 reached zero, so now no HTML may have Hebrew) | Lint shows the exact line in the editor; the HTML count needs no parser. Both can only go down           |
| Tags in texts                | Allowed in keys that end in `Html`, read with `I18n.tHtml`, which escapes the values. Only `b`, `strong`, `i`, `em`, `small`, `br`                                                                                                                                                                                                     | A bold word inside a sentence cannot be split into pieces without breaking word order in other languages |
| Pseudo-language brackets     | `[ … ~~~]` instead of `⟦ ⟧`                                                                                                                                                                                                                                                                                                            | Every font on the site has `[`; the test language must not hide problems behind missing glyphs           |
| `data-i18n` attributes       | Also `data-i18n-alt`, and `data-i18n-options` for values (JSON)                                                                                                                                                                                                                                                                        | Images and texts with numbers needed them                                                                |
| Content by language          | A new file, `js/shared/content.js`, loaded right after `i18n.js`. A section is chosen once and is the same object on every read. In the test language content goes through `I18n.localize`, which walks only arrays and plain objects (so `RegExp` values stay)                                                                        | Keeps `Content.stage2` working everywhere with no change to the code that reads it                       |
| `lang` on units              | Read-only (the site fills it, Claude is not asked) and a non-empty text, not a BCP 47 pattern, because the template uses `pattern` to mean "not empty" and a wrong pattern would be reported as "missing text". `SQU.listed()` is what the map shows; `SQU.all()` still has every unit, and the active unit is always on the map       | `byId` and the saved choice must find a unit in any language                                             |
| Prompts to Claude            | Moved to `locales/` word for word (checked against the old code): `createUnit.prompt`, `dashboard.lesson.prompt`, `buddy.prompt`                                                                                                                                                                                                       | They are written in a language and ask for one                                                           |
| Demo teacher and classes     | Interface texts in the `teacher` section; the class size of the feed's class moved to its content (`myClass.students`)                                                                                                                                                                                                                 | The same names appear on all three teacher pages                                                         |
| Direction                    | `--to-end` in `base.css` for transforms and shadows, `.icon-forward` for forward icons, `I18n.arrows` for arrow characters and keys, `/* כיוון קבוע */` for rules fixed to one side, and `tests/css-direction.test.mjs`. The certificate mirrors its layout. Stage 2's move buttons stay physical (they move in the game world)        | Logical properties cover margins and positions, not transforms, glyphs or canvas                         |

**Added in the review after the steps** (2026-12-13):

- Plural forms for every count that can be 1 (students selected, active students per day, seconds left on the certificate).
- `I18n.compare` (Intl.Collator) for sorting names and `I18n.matches` for search, which ignores case, niqqud and Unicode form.
- XP through `common.xp` (`'{{xp, number}} XP'`) and `I18n.formatNumber`. The badge keeps the plain number in `data-xp`, so saving progress no longer reads the formatted text.
- Text fields take their direction from what is typed (`unicode-bidi: plaintext`; `dir="auto"` turns an empty field left to right in Chrome).
- Parts in another language than the page get their own `lang` and `dir` (WCAG 3.1.2): `Content.langOf`, `I18n.markLang` and `I18n.langAttrs`, used by `data-text` and the map's unit cards.

**Changes Hebrew users can see**, all on purpose:

- Plurals read naturally: "יום אחד ברצף" for 1 (was "1 ימים ברצף"), "לפני יומיים", "שתי הודעות אישיות", "נשאר שלב אחד לאישור".
- When no unit can be made, the list of ready topics ends with "או" (Intl.ListFormat), not a comma.
- Stage 4's scene label names the unit's friend (it said "מאיה" in every unit) in wording that fits a boy or a girl.
- The certificate heading on stage 5 names the active unit in every unit.
- Dates from a date field are read in UTC, so the day no longer comes out one day early west of UTC.
- Stage 3 (step 3.6, done on the user's go-ahead): the signs in the end summary are a list ("…, שאלה על בית הספר ובקשת תמונה"), and two missed signs or two wrong stops read "שני סימנים" and "פעמיים".
- On the dashboard, one selected student reads "נבחר תלמיד אחד" and one active student on a day "פעיל אחד"; one second left on the certificate reads "שנייה אחת".

**How it was checked:**

- `npm run check` after every step (87 tests at the end).
- Text snapshots of 31 page states (every page, and stages 1–5 in each unit), and 34 states clicked through on the teacher pages (creating, reviewing and assigning a unit; the drawer, encouragements and the lesson; the feed), each compared with the code from before the change. The only differences are the ones listed above.
- Screenshots of the 31 states compared pixel by pixel with the old code, next to a second run of the old code to measure the noise from animations. The differences beyond the noise were the intended texts above and stage 5's legend, which was then fixed.
- Every page in `?lang=en-XA`: left to right, no console errors, and no Hebrew apart from the text of a unit a teacher wrote (content, which stays in its own language). The stage 4 length check warns that some actions get longer than 25 characters there, which is what the test language is for.

**Still open:**

- Content that scripts show (stories, characters, chat in the stage pages) is not yet marked with `lang` when it falls back to Hebrew; only `data-text` and the unit cards are. With Hebrew as the only language nothing falls back. Before a second language whose content is only partly translated, the stage scripts need `I18n.markLang` where they show content.
- A real second language, a language menu, and saving texts on a server are outside this plan (see "Not in this change").

## How it is checked

- `npm run check` (format, lint, tests) after every step.
- **Visual comparison:** screenshots of every page in Hebrew before and after, compared pixel by pixel in headless Chrome. Any difference is explained or fixed.
- Every page opened in the pseudo-language: no Hebrew left, layout left-to-right, no cut-off text.
- The flows checked before still work: choosing a unit, creating and playing a unit, the feed, map reset.

## Not in this change

- A real second language and its translation.
- A language menu.
- Saving texts or the language choice on a server (Supabase).
- A full design review for left-to-right layout; the pseudo-language finds the problems, fixing all of them comes with the real language.

## Risks

- **Size:** about 1,050 lines of text in about 30 files. Mitigated by the order above, the guard tests and the visual comparison.
- **Stage 3** is Shira's file. Its step is last and separate, so everything else does not depend on it.
- **Page weight:** i18next adds 52 KB, and pages load the Hebrew content even in another language until content moves to Supabase. Acceptable at this size.
