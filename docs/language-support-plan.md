# Plan: language support

Status: approved plan, not implemented yet (2026-12-12).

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

0. **Backup.** The project is not in git, so first a full copy beside it: `BeeSafe-FINAL-backup-2026-12-12-before-languages`. Putting the project in git before this change is strongly recommended.
1. **Foundation.** Add i18next to `assets/vendor/` with its licence, `js/shared/i18n.js`, an empty `locales/he.js`, the pseudo-language and `data-i18n` support in `page-text.js`. Add the scripts to every page.
2. **Guard tests** (they fail until the move is complete, so they show what is left):
   - every key used in the code and in the HTML exists in Hebrew;
   - every language has the same keys and the same `{{values}}` as Hebrew;
   - no Hebrew letters in `js/pages/`, `js/shared/` and the HTML outside comments, `locales/` and `js/content/`.
3. **Move the interface text**, one area at a time, running `npm run check` and looking at the pages in Hebrew and in the pseudo-language after each:
   1. shared scripts: `utils.js`, `stage-progress.js`, `buddy.js`, `queenb.js`, `sound.js`, `units.js` (the template's error messages)
   2. map and closet
   3. stages 1, 1-generic, 1-feed, 2, 4 and 5
   4. teacher pages: create-unit, dashboard, educator feed
   5. stage 3, with Shira's approval
4. **Learning content per language.** Move the content files to `js/content/he/`. `Content` gives the active language's section and falls back to the Hebrew section (whole sections, so a story never mixes two languages).
5. **Units get a language.** Template version 3 adds a required `lang`; the upgrade step marks existing units `he`. The map lists units in the active language (falling back to Hebrew ones if there are none). Create-unit saves the teacher's language and tells Claude which language to write in.
6. **Direction and formats.**
   - Dates and numbers through `Intl`.
   - Canvas text in stages 4 and 5 takes its direction from the page instead of a fixed `'rtl'`.
   - CSS `left`/`right` rules that depend on reading direction become logical properties (`inset-inline-start`, `margin-inline-end`, `text-align: start`); a test flags new ones.
7. **Docs.** README: how to add a text, how to add a language, the rules above; `docs/unit-template.md` regenerated for `lang`.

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
