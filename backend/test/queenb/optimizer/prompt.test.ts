/** The optimized prompt: what it chooses, what it keeps within the budget, and what it never holds */
import type { ChatTurn } from '@beesafe/shared';
import { expect, test } from 'vitest';
import type { GameContext } from '../../../src/queenb/context/game-context.ts';
import { estimateTokens, optimizePrompt, scrub } from '../../../src/queenb/optimizer/prompt.ts';

const stageContext: GameContext = {
  place: 'stage',
  guidesLang: 'he',
  unit: {
    id: 'u',
    title: 'יחידה',
    summary: 'על חרם בקבוצה',
    lang: 'he',
    stages: [1, 2, 3, 4].map((n) => ({
      n: n as 1 | 2 | 3 | 4,
      gameId: (['evidence', 'sort', 'time-machine', 'swarm'] as const)[n - 1] ?? 'evidence',
      name: `שלב ${String(n)}`,
      game: 'משחק',
      goal: 'מטרה',
      about: '',
      done: n === 1,
    })),
  },
  stage: {
    n: 2,
    gameId: 'sort',
    name: 'ממלכת הדבורה',
    game: 'משחק פלטפורמה',
    goal: 'דרכי זיהוי',
    about: '',
    done: false,
    facts: [],
    instructions: ['רק ההודעה קובעת.'],
    hints: ['רמז ראשון', 'רמז שני', 'רמז שלישי'],
    visible: {
      gameId: 'sort',
      messages: [
        { from: 'דני', text: 'שלחי לי תמונה שלך' },
        { from: 'אמא', text: 'מתי את חוזרת?' },
        { from: 'קבוצת הכיתה', text: 'מחר מביאים בגדי ספורט' },
      ],
    },
  },
};

const lines = (context: string) => context.split('\n');
const labels = (context: string) => lines(context).map((line) => line.split(':')[0]);

test('a question for the answer gets the hints and the place only, in Hebrew and in Arabic', () => {
  for (const message of ['מה התשובה? דני חשוד?', 'شو الجواب؟ دني مشبوه؟']) {
    const { context, intent } = optimizePrompt({ message, history: [], context: stageContext });
    expect(intent).toBe('answer_seeking');
    expect(labels(context)).toEqual(['PLACE', 'HINT', 'HINT']);
    expect(context).not.toContain('שלחי לי תמונה');
  }
});

test('a message about something the game shows gets that text, best match first', () => {
  const { context, intent } = optimizePrompt({ message: 'מה דני רצה?', history: [], context: stageContext });
  expect(intent).toBe('about_item');
  expect(context).toContain('SEEN: [דני] שלחי לי תמונה שלך');
  expect(context).not.toContain('בגדי ספורט');
});

test('a message not understood keeps the question and what the stage is, but not its hints or the progress', () => {
  const message = 'ספרי לי משהו';
  const prompt = optimizePrompt({ message, history: [], context: stageContext });
  expect(prompt).toMatchObject({ intent: 'general', mode: 'general', message });
  /* A hint is for a student who asks for help: sent with anything else, it was the answer to anything */
  expect(labels(prompt.context)).toEqual(['PLACE', 'UNIT', 'HOW']);
});

test('the history keeps the last turns, more for a follow-up, and QueenB’s long replies shortened', () => {
  const history: ChatTurn[] = [
    { from: 'me', text: 'ראשונה' },
    { from: 'queenb', text: 'תשובה ראשונה' },
    { from: 'me', text: 'שנייה' },
    { from: 'queenb', text: 'תשובה שנייה' },
    { from: 'me', text: 'איך משחקים?' },
    { from: 'queenb', text: 'א'.repeat(400) },
  ];
  /* The last two exchanges */
  const usual = optimizePrompt({ message: 'מה המטרה של השלב?', history, context: stageContext });
  expect(usual.history.map((turn) => turn.text.slice(0, 5))).toEqual(['שנייה', 'תשובה', 'איך מ', 'אאאאא']);
  expect(Array.from(usual.history[3]?.text ?? '')).toHaveLength(320);
  /* Three for a follow-up */
  const followUp = optimizePrompt({ message: 'ולמה?', history, context: stageContext });
  expect(followUp.followUp).toBe(true);
  expect(followUp.history.map((turn) => turn.text)).toContain('ראשונה');
});

test('within the budget: what matters least goes first, and the place always stays', () => {
  const history: ChatTurn[] = [
    { from: 'me', text: 'אני תקועה בשלב הזה כבר הרבה זמן' },
    { from: 'queenb', text: 'ב'.repeat(190) },
  ];
  const ask = (budget: number) => optimizePrompt({ message: 'עזרה', history, context: stageContext }, budget);
  const full = ask(10_000);
  expect(full.dropped).toBe(0);
  /* A little less: QueenB's long reply goes before the player's message and before the hints */
  const tight = ask(full.estimate.context + full.estimate.history - 20);
  expect(tight.dropped).toBeGreaterThan(0);
  expect(tight.history.map((turn) => turn.from)).toEqual(['me']);
  expect(labels(tight.context)).toEqual(labels(full.context));
  for (const budget of [150, 80, 40, 1]) {
    const prompt = ask(budget);
    expect(lines(prompt.context)[0], String(budget)).toMatch(/^PLACE: stage 2\/4/);
    if (budget >= 80) expect(prompt.estimate.context + prompt.estimate.history).toBeLessThanOrEqual(budget);
  }
  /* The same budget is not a smaller context for Arabic: both scripts weigh alike */
  expect(estimateTokens('אבגדהוזחטי')).toBe(estimateTokens('ابتثجحخدذر'));
});

test('personal details are taken out of the message and the history, in any digits', () => {
  expect(scrub('הטלפון שלי 050-123-4567')).toBe('הטלפון שלי [personal detail removed]');
  expect(scrub('رقمي ٠٥٠١٢٣٤٥٦٧')).toBe('رقمي [personal detail removed]');
  expect(scrub('תעודת זהות 123456782')).toBe('תעודת זהות [personal detail removed]');
  expect(scrub('write to noa.k@mail.co.il')).toBe('write to [personal detail removed]');
  expect(scrub('תרגיל 4 ושלב 2')).toBe('תרגיל 4 ושלב 2');
  const prompt = optimizePrompt({
    message: 'זה המספר שלי 0521234567',
    history: [{ from: 'me', text: 'המייל שלי dana@gmail.com' }],
    context: stageContext,
  });
  expect(JSON.stringify(prompt)).not.toMatch(/0521234567|dana@gmail/);
});

test('it only chooses: every line is a text of the context, or of the history, as it was', () => {
  const values = JSON.stringify(stageContext);
  for (const message of ['אני תקועה', 'מה דני רצה?', 'כמה נשאר?', 'ספרי לי משהו', 'שו الجواب']) {
    const { context } = optimizePrompt({ message, history: [], context: stageContext });
    for (const line of lines(context)) {
      if (line.startsWith('PLACE:') || line.startsWith('PROGRESS:')) continue;
      const value = line.slice(line.indexOf(':') + 2).replace(/^\[[^\]]+\] /, '');
      expect(values, line).toContain(value.split(' · ')[0]);
    }
  }
});
