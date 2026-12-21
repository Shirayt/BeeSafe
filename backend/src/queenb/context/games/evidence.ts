/**
 * Stage 1, the phone investigation. Only the case and its story are given. The clues are not, though the phone
 * shows them: the game hides them among ordinary messages, and the ordinary ones are the unit's safe messages of
 * stage 2, so neither the clues alone (that they are the clues is the answer) nor the clues with the ordinary ones
 * (which would tell which messages of stage 2 are safe) can be given without an answer
 */
import { isRichUnit } from '@beesafe/shared';
import type { GameAdapter } from './game-adapter.ts';
import { clip, present } from './texts.ts';

/** The ready-made unit whose stage 1 has a page of its own (stage-pages.ts in the client) */
const FEED_UNIT = 'feed';

export const evidence: GameAdapter<'evidence'> = {
  gameId: 'evidence',
  fields: ['case', 'intro', 'lesson', 'hints'],
  page: (unit) => (isRichUnit(unit) ? 'phone-rich' : unit.id === FEED_UNIT ? 'phone-feed' : 'phone-template'),
  instructions: ({ games: { evidence: guide } }, unit) =>
    isRichUnit(unit)
      ? [...guide.rich.steps]
      : unit.id === FEED_UNIT
        ? [guide.feed.mission]
        : [guide.template.instructions, guide.template.mission],
  visible: (part) => ({ gameId: 'evidence', case: clip(part.case), intro: clip(part.intro) }),
  hints: (part) => part.hints,
  lesson: (part) => present(part.lesson),
};
