import type { GameId } from '@beesafe/shared';
import { evidence } from './evidence.ts';
import type { GameAdapter } from './game-adapter.ts';
import { sort } from './sort.ts';
import { swarm } from './swarm.ts';
import { timeMachine } from './time-machine.ts';

/** The adapter of each game. A game added to STAGES must have one here, or this does not compile */
export const GAME_ADAPTERS: { readonly [G in GameId]: GameAdapter<G> } = {
  evidence,
  sort,
  'time-machine': timeMachine,
  swarm,
};
