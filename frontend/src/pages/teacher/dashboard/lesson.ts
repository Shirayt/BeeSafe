/**
 * The sample lesson, with no React in it: a ten-minute plan built from one or two warning signs of the class's
 * signs map. Without AI this is the whole lesson generator (the plan's AI section); it has the shape the AI answer
 * would have, so the page can show either
 */
import type { DashboardSign, SampleLesson } from '../../../content/types.ts';
import { shownSigns } from './demo-class.ts';

export interface LessonPart {
  title: string;
  minutes: number;
  text: string;
  /** A message to write on the board, and who sent it */
  board?: string;
  boardFrom?: string;
  /** Questions for the discussion */
  questions?: string[];
  /** The sentence the class takes with it */
  take?: string;
}

export interface Lesson {
  title: string;
  goal: string;
  parts: LessonPart[];
}

/** The signs a lesson is about: those asked for, and when it is only one, the weakest other one beside it */
export function lessonSigns(signs: readonly DashboardSign[], names: readonly string[]): DashboardSign[] {
  const chosen = names
    .map((name) => signs.find((sign) => sign.name === name))
    .filter((sign) => sign !== undefined);
  const [only] = chosen;
  if (chosen.length === 1 && only) {
    const other = shownSigns(signs).find((sign) => sign.name !== only.name);
    if (other) chosen.push(other);
  }
  return chosen;
}

/** The sample lesson for one sign or two */
export function sampleLesson(
  content: SampleLesson,
  impersonationSign: string,
  first: DashboardSign,
  second?: DashboardSign,
): Lesson {
  const version = second ? 'twoSigns' : 'oneSign';
  const fill = (text: string) =>
    text
      .replace('{sign}', first.name)
      .replace('{secondSign}', second?.name ?? '')
      .replace('{secondExample}', second?.example ?? '');
  const { opening, discussion, closing } = content;
  const { impersonation, general } = discussion.howToCheck;
  return {
    title: fill(content.title[version]),
    goal: content.goal[version],
    parts: [
      {
        title: opening.title,
        minutes: opening.minutes,
        text: opening.text,
        board: first.example,
        boardFrom: first.from,
      },
      {
        title: discussion.title,
        minutes: discussion.minutes,
        text: discussion.text,
        questions: [
          discussion.whyReply,
          first.name === impersonationSign ? impersonation : general,
          fill(discussion.lastQuestion[version]),
        ],
      },
      {
        title: closing.title,
        minutes: closing.minutes,
        text: closing.text,
        take: [first.why, second?.why].filter(Boolean).join(' '),
      },
    ],
  };
}

/** The lesson as plain text, for copying */
export function lessonAsText(
  lesson: Lesson,
  words: { goal: string; minutes: (minutes: number) => string; boardCopy: (text: string) => string },
): string {
  return [
    lesson.title,
    `${words.goal} ${lesson.goal}`,
    ...lesson.parts.map(
      (part) =>
        `${part.title} (${words.minutes(part.minutes)}): ${part.text}` +
        (part.board ? `\n${words.boardCopy(part.board)}` : '') +
        (part.questions ? `\n${part.questions.map((question) => `- ${question}`).join('\n')}` : '') +
        (part.take ? `\n${part.take}` : ''),
    ),
  ].join('\n\n');
}
