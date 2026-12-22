/**
 * QueenB's direct answers: a question about where the player is, how the stage is played, what it teaches, or how
 * far they got, answered from the game context with no AI. The chat service asks here after the safety check and
 * the game context, and before the optimizer and the provider (services/queenb-chat.service.ts).
 *
 * Conservative on purpose: a message is answered only when it is one of the questions (direct-lines.ts, matched by
 * @beesafe/shared queenb/questions.ts: its fillers, a pronoun at the other end, one typing mistake) and nothing
 * more, is not a follow-up ("and the goal?"), does not seek a stage's answer, and the context has what the answer
 * needs, in the language asked. Otherwise null, and the message goes on to the AI as before. A wrong direct answer is
 * worse than an AI call.
 *
 * Nothing is written for a unit: the stage's name, game and goal are from the shared guides, its instructions from
 * its game's adapter, and the progress from the player's scores, for a ready-made unit and a teacher's alike. Hints
 * are not answered here: the client gives them, one after the other (Buddy.tsx), and a second count here would
 * repeat or skip one.
 */
import { questionMatcher } from '@beesafe/shared';
import type { GameContext, StageSummary } from '../context/game-context.ts';
import { intentsOf } from '../optimizer/classify.ts';
import { validateReply } from '../safety/safety.ts';
import { LINES, QUESTIONS, type DirectLang } from './direct-lines.ts';

export const DIRECT_KINDS = ['whichStage', 'howToPlay', 'goal', 'progress'] as const;
export type DirectKind = (typeof DIRECT_KINDS)[number];

export interface DirectAnswer {
  kind: DirectKind;
  text: string;
  /** The word taken as a typing mistake, if one was: for the developer's trace */
  typo: string | null;
}

const LANGS: readonly DirectLang[] = ['he', 'ar'];
/* The questions of each language, as the shared matcher takes them: see @beesafe/shared queenb/questions.ts */
const MATCHERS = LANGS.map((lang) => ({
  lang,
  match: questionMatcher(
    Object.fromEntries(DIRECT_KINDS.map((kind) => [kind, QUESTIONS[kind][lang]])) as Record<
      DirectKind,
      readonly string[]
    >,
  ),
}));

/** Which question the message is, in which language, and the word taken as a typing mistake, or null */
export function questionOf(
  message: string,
  only?: DirectLang,
): { kind: DirectKind; lang: DirectLang; typo: string | null } | null {
  if (intentsOf(message).includes('answer_seeking')) return null;
  for (const { lang, match } of MATCHERS) {
    if (only && lang !== only) continue;
    const found = match(message);
    if (found) return { ...found, lang };
  }
  return null;
}

/** Which question the message is, or null */
export const directKindOf = (message: string): DirectKind | null => questionOf(message)?.kind ?? null;

const langOf = (tag: string): string => tag.toLowerCase().split('-')[0] ?? '';

/** The next stage not finished, or null when all are */
const nextOf = (stages: readonly StageSummary[]) => stages.find((stage) => !stage.done) ?? null;

/** The answer, from the context; null when the context does not have it in the language asked */
function compose(
  kind: DirectKind,
  { place, stage, unit, guidesLang }: GameContext,
  lang: DirectLang,
): string | null {
  /* The stage's names and instructions are in the guides' language: only an answer all in the language asked */
  if (langOf(guidesLang) !== lang) return null;
  const lines = LINES[lang];
  /* The unit's title only when it is in the language asked too (a teacher's unit is in the one it was written in) */
  const title = unit && langOf(unit.lang) === lang ? unit.title : null;
  const total = unit?.stages.length ?? 0;
  if (place === 'stage' && stage && unit) {
    const line = { n: stage.n, total, name: stage.name, game: stage.game };
    switch (kind) {
      case 'whichStage':
        return stage.name && stage.game ? lines.stage(line) : null;
      case 'howToPlay': {
        const instructions = stage.instructions.slice(0, 3).join(' ').trim();
        return instructions ? lines.howToPlay(instructions) : null;
      }
      case 'goal':
        return stage.goal && stage.name ? lines.goal(line, stage.goal) : null;
      case 'progress':
        break;
    }
  }
  if (place === 'closet') return kind === 'whichStage' ? lines.closet : null;
  if (!unit || total === 0) return null;
  const next = nextOf(unit.stages);
  const done = unit.stages.filter((each) => each.done).length;
  if (kind === 'progress') return lines.progress(done, total, title, next && { n: next.n, name: next.name });
  if (place !== 'map') return null;
  /* On the map, "where am I" is the next stage, and "how do I play" is in it; the goal needs a stage */
  if (kind === 'whichStage')
    return next ? lines.mapNext({ n: next.n, name: next.name }, title) : lines.allDone(title);
  if (kind === 'howToPlay' && next) return lines.mapHowToPlay({ n: next.n, name: next.name });
  return null;
}

/**
 * QueenB's direct answer to the message, or null for the AI. Only in Hebrew and Arabic, the languages of her lines.
 * The answer is checked as a provider's reply is (validateReply): one that would not pass is not given
 */
export function directAnswer(message: string, context: GameContext, lang: string): DirectAnswer | null {
  const asked = langOf(lang);
  if (asked !== 'he' && asked !== 'ar') return null;
  /* Asked in the page's language only: a question in another goes to the AI, which can answer in it */
  const question = questionOf(message, asked);
  if (!question) return null;
  const { kind, typo } = question;
  const text = compose(kind, context, asked);
  if (!text || validateReply(text, lang)) return null;
  return { kind, text, typo };
}
