/* What stage 4 plays for a unit, as loadSquad() in stage-4.js chose it: the unit's s4, cleaned, or the content's
   general set when the unit has too few actions */
import { isRichUnit, LIMITS, type StoredUnit } from '@beesafe/shared';
import type {
  HowToPlayPart,
  ReachFriendText,
  Squad,
  SquadAction,
  Stage4Text,
} from '../../../content/types.ts';

/** Fewer than these, and the general set is played instead */
export const MIN_HELPFUL = 4;
export const MIN_HARMFUL = 3;
/** The length that still fits a bubble on one line; longer texts wrap to two */
export const ONE_LINE = 25;

/** Everything stage 4 shows for a unit */
export interface SquadPlan {
  squad: Squad;
  /** The brief's two parts, and the line when the friend appears; {friend} is still in them */
  howToPlay: readonly [HowToPlayPart, HowToPlayPart];
  reachFriend: ReachFriendText;
  /** The lesson at the end */
  lesson: string;
  /** The actions are the unit's own, written in its language; otherwise the content's general set */
  ownActions: boolean;
  /** The lesson is the unit's own s4.lesson */
  ownLesson: boolean;
  /** What a unit's author would want to fix; the page logs them in development */
  problems: string[];
}

/** The unit's own s4, as far as it has one: a rich unit may have none */
interface RawSquad {
  friend?: unknown;
  scenario?: unknown;
  helpful?: unknown;
  harmful?: unknown;
}

/** A text with its spaces tidied, or '' when it is not a text or is empty */
const tidy = (value: unknown): string =>
  typeof value === 'string' && value.trim() ? value.trim().replace(/\s+/g, ' ') : '';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The actions that have a text: cut to what a bubble holds, with a general "why" for those without one */
function cleanActions(
  list: unknown,
  name: 'helpful' | 'harmful',
  defaultWhy: string,
  problems: string[],
  warnMissing: boolean,
): SquadAction[] {
  if (!Array.isArray(list)) {
    if (warnMissing) problems.push(`"${name}" is missing or not a list`);
    return [];
  }
  const max = LIMITS.maxLength.action;
  const actions: SquadAction[] = [];
  list.forEach((action: unknown, i) => {
    const raw = isRecord(action) ? action : {};
    let text = tidy(raw.text);
    if (!text) {
      problems.push(`${name}[${String(i)}] has no text, skipped`);
      return;
    }
    if (text.length > ONE_LINE)
      problems.push(
        `${name}[${String(i)}] "${text}" is ${String(text.length)} characters (aim for ~${String(ONE_LINE)}): it wraps to 2 lines${text.length > max ? ` and is cut at ${String(max)}` : ''}`,
      );
    if (text.length > max) text = `${text.slice(0, max - 1)}…`;
    let why = tidy(raw.why);
    if (!why) {
      problems.push(`${name}[${String(i)}] "${text}" has no "why", using a general line`);
      why = defaultWhy;
    }
    actions.push({ text, why });
  });
  return actions;
}

/** The squad, the texts and the lesson of stage 4 for `unit` */
export function squadFor(unit: StoredUnit, content: Stage4Text): SquadPlan {
  const rich = isRichUnit(unit);
  const raw: RawSquad | undefined = unit.s4;
  const problems: string[] = [];
  if (!raw) problems.push('has no s4 content, using the general set');
  const general = content.generalSquad;

  let helpful = cleanActions(raw?.helpful, 'helpful', content.defaultWhy.helpful, problems, !!raw);
  let harmful = cleanActions(raw?.harmful, 'harmful', content.defaultWhy.harmful, problems, !!raw);
  const ownActions = helpful.length >= MIN_HELPFUL && harmful.length >= MIN_HARMFUL;
  if (!ownActions) {
    if (raw)
      problems.push(
        `needs at least ${String(MIN_HELPFUL)} helpful and ${String(MIN_HARMFUL)} harmful (has ${String(helpful.length)} / ${String(harmful.length)}), using the general set`,
      );
    helpful = [...general.helpful];
    harmful = [...general.harmful];
  }
  const [, mostHelpful] = LIMITS.helpful;
  const [, mostHarmful] = LIMITS.harmful;
  if (helpful.length > mostHelpful) {
    problems.push(`more than ${String(mostHelpful)} helpful items: using the first ${String(mostHelpful)}`);
    helpful = helpful.slice(0, mostHelpful);
  }
  if (harmful.length > mostHarmful) {
    problems.push(`more than ${String(mostHarmful)} harmful items: using the first ${String(mostHarmful)}`);
    harmful = harmful.slice(0, mostHarmful);
  }

  let friend = tidy(raw?.friend);
  if (!friend) {
    if (raw) problems.push('"friend" is missing');
    friend = general.friend;
  }
  let scenario = tidy(raw?.scenario);
  if (!scenario) {
    if (raw) problems.push('"scenario" is missing');
    scenario = general.scenario;
  }

  /* A unit in the template: its friend may be a boy or a girl, so the texts written for any friend */
  const texts = rich
    ? { howToPlay: content.brief.howToPlay, reachFriend: content.reachFriend, lesson: content.end.key }
    : {
        howToPlay: content.otherUnits.howToPlay,
        reachFriend: content.otherUnits.reachFriend,
        lesson: unit.s4.lesson ?? content.otherUnits.lesson,
      };
  const ownLesson = !rich && unit.s4.lesson !== undefined;
  return { squad: { scenario, friend, helpful, harmful }, ...texts, ownActions, ownLesson, problems };
}

/** `text` with the friend's name in place of {friend} */
export const withFriend = (text: string, friend: string): string => text.replaceAll('{friend}', friend);
