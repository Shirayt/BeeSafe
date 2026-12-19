/* What stage 4 plays for a unit, from its Swarm (version 5 `s4`): the friend, the scenario, the actions and the lesson. The
   unit's data is played as it is: a Swarm with too few actions is refused when it is read (the validator), and is never
   filled up with others */
import { LIMITS_V5, type StoredUnit, type Swarm } from '@beesafe/shared';
import type { HowToPlayPart, ReachFriendText, Squad, SwarmText } from '../../../content/types.ts';

/** The length that still fits a bubble on one line; longer texts wrap to two */
export const ONE_LINE = 25;

/** Everything stage 4 shows for a unit */
export interface SquadPlan {
  squad: Squad;
  /** The brief's two parts, and the line when the friend appears, for the friend's gender; {friend} is still in them */
  howToPlay: readonly [HowToPlayPart, HowToPlayPart];
  reachFriend: ReachFriendText;
  /** The lesson at the end */
  lesson: string;
  /** The lesson is the unit's own s4.lesson, written in its language */
  ownLesson: boolean;
}

/**
 * The unit's Swarm: the one the server sends beside the unit (UnitView.swarm) or the unit's own `s4`. Both are version 5
 * `s4` (version 4's is a subset of it); at the switch to version 5 it is always the unit's own, and this is `unit.s4`
 */
export function swarmOf(unit: StoredUnit, beside?: Swarm): Swarm {
  if (beside) return beside;
  /* A unit with all of its own stages has its own s4; a rich unit has only the s4 that its Swarm repeats */
  if ('s2' in unit && unit.s4) return unit.s4;
  throw new Error(`Unit ${unit.id} has no Swarm: its stage 4 is not in its unit nor beside it`);
}

/** The squad, the texts and the lesson of stage 4 for a Swarm */
export function squadFor(swarm: Swarm, content: SwarmText): SquadPlan {
  const { friend, scenario, friendGender, lesson } = swarm;
  const texts = content.friendTexts[friendGender ?? 'neutral'];
  return {
    squad: {
      friend,
      scenario,
      /* The game plays the first of each that a level holds */
      helpful: swarm.helpful.slice(0, LIMITS_V5.helpful.use),
      harmful: swarm.harmful.slice(0, LIMITS_V5.harmful.use),
    },
    howToPlay: texts.howToPlay,
    reachFriend: texts.reachFriend,
    lesson: lesson ?? content.lesson,
    ownLesson: lesson !== undefined,
  };
}

/** `text` with the friend's name in place of {friend} */
export const withFriend = (text: string, friend: string): string => text.replaceAll('{friend}', friend);
