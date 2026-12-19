# Visual parity of the phone investigation (v5 against the original)

Done 2026-12-19, before the next stage (unit-based loading of `s1`). The question: does Noa's investigation, now built from v5 JSON through `buildPhoneView`, look and behave as the original implementation (commit `937007f`)?

**Answer: yes.** Nothing in Noa's phone differs in layout, size, spacing, type, icons, colours, picture cropping or direction. One gap in the generic layer was found with the second case and fixed (below).

## How it was measured

- **Baseline:** the committed code (`git archive` of `937007f`) in a scratch folder, with its own `shared/`, on its own servers.
- **One spec for both builds:** [e2e/screens/phone-parity.spec.ts](../e2e/screens/phone-parity.spec.ts). It drives the page only by what a player sees (order of apps, order of items, their text) and never by an item id, so the same file runs unchanged on both builds. Texts it needs are in [e2e/screens/parity-texts.json](../e2e/screens/parity-texts.json).
- **Matrix:** Hebrew and Arabic, each at 1280 px and 390 px. 65 screenshots each, 260 in all: the brief, the home screen, all 12 apps with every screen that opens inside them (4 threads, Pixo profiles and the bell, Instagram posts and stories, every gallery photo, the image search before and after each scan, notes, mail, browser, calls and its second tab, calendar), a collected item, the board, the link editor with a card picked, QueenB's hint, a wrong then right explanation, a completed link, the reward dialog, the ending and the board after the case.
- **Order of runs:** baseline first, then the current build, never the reverse. The baseline screenshots were never replaced to make the current build pass.
- **What is not compared:** QueenB's floating bee (it wanders by timers) is masked, except in the hint shot, where it is the subject. Chance (`Math.random`) is pinned, so the answers' order and QueenB's closing line are the same.

## Result

| Run                       | Tolerance                                            | Result                                            |
| ------------------------- | ---------------------------------------------------- | ------------------------------------------------- |
| All four combinations     | the project's (0.2% of pixels, colour threshold 0.1) | **260 of 260 identical**                          |
| Hebrew and Arabic desktop | no pixel may differ, mouse parked, 2 s settle        | **0 differences**                                 |
| Hebrew and Arabic mobile  | no pixel may differ, mouse parked, 2 s settle        | a few pixels in 2 or 3 shots per language (below) |

The few pixels at zero tolerance (7 to 133 of about 1.2 million) are always the same three places, and never the same shot twice in a row:

- the back button's chevron or the thread's avatar ring, a pixel off while the phone's screen settles (a JS spring that Playwright cannot fast-forward). With a longer settle, most of these vanish;
- the rounded corners of the reward dialog (anti-aliasing).

A real layout difference would show in every screen that has the element, in both languages, and did not.

### Differences that were not regressions

Found on the way, all in the test and not in the game, and fixed there: the order of the answers and QueenB's closing line are random; the reward dialog opens 1.6 s after the third link; a hovered button caught mid-transition; the page's sticky bar was drawn where the last click had scrolled to; `#boardBtn` exists only on a narrow screen, and clicking it on desktop waited for ever.

Intended text changes (none appeared in the shots): the general hint now says "there is another item on the phone that can connect to what you collected".

## The second case

"The missing package" has no screenshots to compare with, so it is looked at for what a person would call broken: [e2e/screens/phone-second-case.spec.ts](../e2e/screens/phone-second-case.spec.ts). It fails on sideways scrolling (page or phone screen), a broken picture, or an app with nothing below its title. It then plays all five links to the end, putting away every reward dialog as a player would, and writes a screenshot of each screen for a person to look at.

It opens the unit `missing-package` by its address (`/units/missing-package/stages/1`); the server sends the case with the unit, so nothing has to be swapped.

    SECOND_CASE_OUT=<folder> npm run test:screens -- phone-second-case

Result for the two languages at both sizes: no sideways scrolling, no broken pictures, all 12 apps open, all five links solve, the case's own ending shows. One finding:

- **The image search opened completely blank** (no title bar, no back button). It offers the profile pictures the case has matches for and the gallery photos marked `searchable`; the case has neither, and the neutral photos the game adds for an empty gallery are not added to a gallery that has photos. `ImageSearch` returned `null`. Not a regression (Noa's phone always has photos to check), but a hole for any case without them. **Fixed:** the app now opens with its title bar and a line in the existing "no match" tile, "there are no photos to check on this phone yet", in Hebrew and Arabic, with a test in `second-case.test.tsx`. Noa's phone cannot reach the new branch.

| Before (blank)                                                                                  | After                                                                                                                          |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| ![The image search before the fix: a blank phone screen](visual-parity/image-search-before.png) | ![The image search after the fix: title bar and a line saying there is nothing to check](visual-parity/image-search-after.png) |

### A decision left open

The line above says honestly that there is nothing to check. The alternative is to give such a case neutral searchable photos, so the app is useful, not just present. That would add photos to a gallery the case already filled, against the rule that neutral content is only for apps the case has nothing in. Not done; say if you want it.

### Texts to be read by a native speaker

The empty-image-search line in Hebrew and Arabic (new), together with the defaults, the background content and the second case's text (earlier).

## Keeping it light

260 screenshots are a one-time check for the migration, not for every change. For later work run the existing `npm run test:screens` (a few pages per language) and, for the phone, `PARITY_HOME_ONLY=1` with `PARITY_TAG=` of your own (brief and home only, about 15 seconds). The screenshots are in `e2e/.screens/`, which git ignores.
