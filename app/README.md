# BeeSafe in React

The React version of BeeSafe, one game at a time. The site one level up stays as it is until a game here
replaces its page. The pilot is stage 3 (the time machine), drawn with PixiJS, as decided on 14/12
(see `docs/decisions.md` on the `docs/claude-md` branch).

## Run it

```powershell
cd app
npm ci
npm run dev
```

The game opens at http://localhost:5178. `npm run check` type-checks and runs the tests; `npm run build`
writes the site to `app/dist/`.

## How it is built

| Where                                    | What                                                                                                                                                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/legacy.ts`, `src/legacy-globals.ts` | Read `locales/he.js` and `js/content/he/stage-3.js` as they are. The texts and the content keep one source, shared with the current site.           |
| `src/i18n.ts`                            | i18next over `locales/he.js`: `t('stage3.guide.praise', { why })`.                                                                                  |
| `src/stage3/engine.ts`                   | The rules, without React and without drawing: when a stop catches a sign, the stars, the summary by day. Tested in `engine.test.ts`.                |
| `src/stage3/Stage3.tsx`                  | The order of the game and the buttons, in React.                                                                                                    |
| `src/stage3/draw.ts`, `Screen.tsx`       | The screen of the machine in PixiJS: the room, the phone, the bubbles, the notifications, the stamp. Hebrew goes through `HTMLText`, right to left. |
| `src/stage3/fonts.ts`                    | Loads Fredoka through Pixi's `Assets`, so `HTMLText` draws and measures Hebrew in the site's font.                                                  |
| `src/stage3/useStopWords.ts`             | Stopping with the voice ("עצור!"), with the browser's speech recognition.                                                                           |

The rules of the README one level up still hold here: no text in the code (texts in `locales/`, content in
`js/content/`), logical CSS properties, and `npm run check` passes.

## Not in the pilot yet

- The room's life (QueenB moving, the cat, the lamp), the time tape, the dial you turn and the photo from the
  future. The dial is a button for now.
- Sounds, XP saved to the map, the QueenB buddy and the progress bar of the unit.
- Units from the template (`otherUnits` in the content), and languages other than Hebrew.
- The images from the Supabase bucket (they are on a branch that is not merged yet).
