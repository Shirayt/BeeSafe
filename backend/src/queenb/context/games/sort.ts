/**
 * Stage 2, the platform game: every message with its sender, as the creatures bring them. Whether it is a red
 * flag, its sign, the words the lens marks, who is really behind it and why are the answer, and are not read. The
 * messages are in the order of their texts, since a unit may list its red flags first. Those of the hard level
 * only are given too, without saying so: the game shows them on that level
 */
import { kingdomPools } from '@beesafe/shared';
import type { GameAdapter } from './game-adapter.ts';
import { clip, inOwnOrder, present } from './texts.ts';

export const sort: GameAdapter<'sort'> = {
  gameId: 'sort',
  page: 'kingdom',
  fields: [
    'messages[].from',
    'messages[].text',
    'worlds[].messages[].from',
    'worlds[].messages[].text',
    'lesson',
    'hints',
  ],
  /* The city's opening (cityIntro) is left out: which of the two the game shows depends on whether a message
     pretends to be from someone else, which is part of the answer */
  instructions: ({ games }) => [games.sort.brief.text],
  visible: (part) => ({
    gameId: 'sort',
    messages: inOwnOrder(
      [
        ...new Map(
          Object.values(kingdomPools(part))
            .flat()
            .map((message) => [JSON.stringify([message.from, message.text]), message]),
        ).values(),
      ]
        .map(({ from, text }) => ({ from: clip(from), text: clip(text) }))
        .filter(({ text }) => text),
      ({ from, text }) => `${text}\u0000${from}`,
    ),
  }),
  hints: (part) => part.hints,
  lesson: (part) => present(part.lesson),
};
