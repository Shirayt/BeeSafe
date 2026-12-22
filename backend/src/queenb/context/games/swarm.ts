/**
 * Stage 4, the swarm: the friend, what happened to them, and the texts of the bubbles, those that help mixed with
 * those that do not, as the game shows them all alike. Which list a text is in, and why, are the answer
 */
import { LIMITS_V5 } from '@beesafe/shared';
import type { GameAdapter } from './game-adapter.ts';
import { clip, mixed, present } from './texts.ts';

const FRIEND = '{friend}';

/** A bubble's text as the game shows it: cut at the length of one bubble */
const bubble = (text: string): string => clip(text, LIMITS_V5.actionLength);

export const swarm: GameAdapter<'swarm'> = {
  gameId: 'swarm',
  page: 'swarm',
  fields: ['friend', 'scenario', 'helpful[].text', 'harmful[].text', 'lesson', 'hints'],
  instructions: ({ games }, part) => {
    const friend = present(part.friend);
    return games.swarm.howToPlay
      .map(({ title, text }) => `${title}: ${text}`)
      .flatMap((line) => (!line.includes(FRIEND) ? [line] : friend ? [line.replaceAll(FRIEND, friend)] : []));
  },
  visible: (part) => ({
    gameId: 'swarm',
    friend: clip(part.friend),
    scenario: clip(part.scenario),
    texts: mixed(
      part.helpful.slice(0, LIMITS_V5.helpful.use).map(({ text }) => bubble(text)),
      part.harmful.slice(0, LIMITS_V5.harmful.use).map(({ text }) => bubble(text)),
    ),
  }),
  hints: (part) => part.hints,
  lesson: (part) => present(part.lesson),
};
