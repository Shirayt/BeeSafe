/* The messages of stage 2 for a unit, from its Bee Kingdom (version 5 `s2`): what each world plays, the line on
   entering it, and the lesson. Every unit is played the same way; nothing here knows a unit, a character or a story */
import {
  kingdomForLevel,
  kingdomPools,
  WORLD_IDS,
  type BeeKingdom,
  type SortMessage,
  type StoredUnit,
} from '@beesafe/shared';
import type { KingdomMessage, BeeKingdomText, TitledText } from '../../../content/types.ts';
import type { Level } from '../kit/LevelButtons.tsx';
import { WORLDS, type WorldIndex } from './worlds.ts';

/** How many safe messages and red flags a world takes, at most */
export const SAFE_PER_WORLD = 5;
export const FLAGS_PER_WORLD = 6;

/** What stage 2 shows for a unit */
export interface KingdomPlan {
  /** The messages of each world, before the level and chance choose among them; the boss's come from the worlds' */
  messagesOf: (world: WorldIndex) => readonly KingdomMessage[];
  /** The line on entering each world */
  introOf: (world: WorldIndex) => TitledText;
  /** The lesson at the end */
  lesson: string;
  /** The lesson is the unit's own s2.lesson, written in its language */
  ownLesson: boolean;
}

/**
 * The unit's Bee Kingdom: the one the server sends beside the unit (UnitView.beeKingdom) or the unit's own `s2`. Both are
 * version 5 `s2`; at the switch to version 5 it is always the unit's own, and this is `unit.s2`
 */
export function kingdomOf(unit: StoredUnit, beside?: BeeKingdom): BeeKingdom {
  if (beside) return beside;
  if ('s2' in unit) return unit.s2;
  throw new Error(`Unit ${unit.id} has no Bee Kingdom: its stage 2 is not in its unit nor beside it`);
}

/** The game plays the message as the unit wrote it; only the name of who is behind the account is the content's */
const presented = ({ realFrom, ...message }: SortMessage): KingdomMessage => ({
  ...message,
  ...(realFrom !== undefined && { realSender: realFrom }),
});

export function kingdomPlanFor(s2: BeeKingdom, content: BeeKingdomText): KingdomPlan {
  const pools = kingdomPools(s2);
  /* A message is the same object wherever it is played, and a pool that two worlds share is one list */
  const made = new Map<SortMessage, KingdomMessage>();
  const lists = new Map<readonly SortMessage[], readonly KingdomMessage[]>();
  const listOf = (pool: readonly SortMessage[]): readonly KingdomMessage[] => {
    let list = lists.get(pool);
    if (!list) {
      list = pool.map((message) => {
        let each = made.get(message);
        if (!each) made.set(message, (each = presented(message)));
        return each;
      });
      lists.set(pool, list);
    }
    return list;
  };
  const poolOf = (world: WorldIndex) => pools[WORLD_IDS[world]];
  /* The city's opening explains accounts that pretend; when none of the city's messages does, it is another one */
  const pretends = pools.city.some((message) => message.realFrom !== undefined);
  const openings = new Map(s2.worlds?.map(({ world, opening }) => [world, opening]));
  return {
    messagesOf: (world) => listOf(poolOf(world)),
    introOf: (world) => {
      const own =
        WORLDS[world].theme === 'city' && !pretends ? content.cityIntro : content.worlds[world].intro;
      const opening = openings.get(WORLD_IDS[world]);
      return opening === undefined ? own : { title: own.title, text: opening };
    },
    lesson: s2.lesson ?? content.end.key,
    ownLesson: s2.lesson !== undefined,
  };
}

/** The messages a level plays: the basic level leaves out the grey cases */
export const forLevel = (messages: readonly KingdomMessage[], level: Level): KingdomMessage[] =>
  kingdomForLevel(messages, level === 'hard');

/**
 * A world's creatures' messages: up to 5 safe and 6 red flags of the level's, shuffled, as many as the world has
 * places. `shuffle` decides the order
 */
export function pickWorldMessages(
  messages: readonly KingdomMessage[],
  level: Level,
  places: number,
  shuffle: <T>(list: readonly T[]) => T[],
): KingdomMessage[] {
  const pool = shuffle(forLevel(messages, level));
  return shuffle([
    ...pool.filter((message) => !message.flag).slice(0, SAFE_PER_WORLD),
    ...pool.filter((message) => message.flag).slice(0, FLAGS_PER_WORLD),
  ]).slice(0, places);
}
