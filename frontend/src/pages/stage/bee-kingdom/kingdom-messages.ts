/* The messages of stage 2 for a unit, as stage-2.js chose them: a rich unit plays each world's messages from the
   content; a unit in the template plays its own s2 messages in every world */
import { isRichUnit, LIMITS, type StoredUnit } from '@beesafe/shared';
import type { KingdomMessage, BeeKingdomText, TitledText } from '../../../content/types.ts';
import type { Level } from '../kit/LevelButtons.tsx';
import { WORLDS, type WorldIndex } from './worlds.ts';

/** How many safe messages and red flags a world takes, at most */
export const SAFE_PER_WORLD = 5;
export const FLAGS_PER_WORLD = 6;

/** What stage 2 shows for a unit */
export interface KingdomPlan {
  /** The messages of each world, before the level and chance choose among them; the boss's come from every world */
  messagesOf: (world: WorldIndex) => readonly KingdomMessage[];
  /** The line on entering each world */
  introOf: (world: WorldIndex) => TitledText;
  /** The lesson at the end */
  lesson: string;
  /** The messages are the unit's own, written in its language; otherwise the content's */
  ownMessages: boolean;
  /** The lesson is the unit's own s2.lesson */
  ownLesson: boolean;
}

export function kingdomPlanFor(unit: StoredUnit, content: BeeKingdomText): KingdomPlan {
  if (isRichUnit(unit)) {
    const everyWorld = content.worlds.flatMap((world) => world.messages);
    return {
      messagesOf: (world) => (WORLDS[world].theme === 'boss' ? everyWorld : content.worlds[world].messages),
      introOf: (world) => content.worlds[world].intro,
      lesson: content.end.key,
      ownMessages: false,
      ownLesson: false,
    };
  }
  /* The unit's realFrom is the content's realSender */
  const own: KingdomMessage[] = unit.s2.messages
    .slice(0, LIMITS.messages[1])
    .map(({ realFrom, ...message }) => ({
      ...message,
      ...(realFrom !== undefined && { realSender: realFrom }),
    }));
  /* The city's opening explains accounts that pretend; a unit without one gets another */
  const pretends = own.some((message) => message.realSender);
  return {
    messagesOf: () => own,
    introOf: (world) =>
      WORLDS[world].theme === 'city' && !pretends
        ? content.otherUnits.cityIntro
        : content.worlds[world].intro,
    lesson: unit.s2.lesson ?? content.end.key,
    ownMessages: true,
    ownLesson: unit.s2.lesson !== undefined,
  };
}

/** The messages a level plays: the basic level leaves out the grey cases */
export const forLevel = (messages: readonly KingdomMessage[], level: Level): KingdomMessage[] =>
  messages.filter((message) => level === 'hard' || !message.hardOnly);

/**
 * A world's creatures' messages: up to 5 safe and 6 red flags of the level's, shuffled, as many as the world has
 * places. `shuffle` decides the order, as Utils.shuffle did on the old page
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
