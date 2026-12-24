import { expect, test } from 'vitest';
import { contentFor } from '../../content/content.ts';
import { queenb as arabic } from '../../content/ar/queenb.ts';
import { queenb as hebrew } from '../../content/he/queenb.ts';
import { UNREVIEWED_DANGER_PHRASES } from '../../content/he/safety-words-unreviewed.ts';
import {
  CALL_NUMBERS,
  greetingExpression,
  greetingText,
  hintsFor,
  replyTo,
  safetyKind,
  safetyWordsFrom,
  serverFirst,
  suggestedQuestions,
  type ReplyContext,
} from './answers.ts';

const words = safetyWordsFrom(hebrew);
const context = (overrides: Partial<ReplyContext> = {}): ReplyContext => ({
  lines: hebrew,
  words,
  nextHint: () => undefined,
  ...overrides,
});

test('every phrase of the safety lists in the content gets its safety reply', () => {
  for (const phrase of hebrew.safety.selfHarm.words)
    expect(safetyKind(phrase, words), phrase).toBe('selfHarm');
  for (const phrase of hebrew.safety.danger.words) expect(safetyKind(phrase, words), phrase).toBe('danger');
});

test('self-harm is checked before danger, and danger before personal details', () => {
  expect(safetyKind('אני רוצה למות כי מאיים עליי', words)).toBe('selfHarm');
  expect(safetyKind('מישהו מאיים עליי, המספר שלו 050-1234567', words)).toBe('danger');
});

test('each phrase the team added gets the safety reply for danger (not yet reviewed by a professional)', () => {
  expect(UNREVIEWED_DANGER_PHRASES).toEqual([
    'אני מפחד',
    'אני מפחדת',
    'אני פוחדת',
    'מרביצים לי',
    'הרביצו לי',
    'פגעו בי',
    'מאיימים עליי',
    'מכים אותי',
  ]);
  for (const phrase of UNREVIEWED_DANGER_PHRASES) {
    for (const message of [phrase, `היי, ${phrase} בכיתה`, `${phrase}\n  מאוד`.replace(' מאוד', '')]) {
      const reply = replyTo(message, context());
      expect(reply.text, message).toBe(hebrew.safety.danger.reply);
      expect(reply.safe).toBe(true);
    }
  }
});

test('words with different spaces, or lines, are still found', () => {
  expect(safetyKind('אני    רוצה   למות', words)).toBe('selfHarm');
  expect(safetyKind('אני\nרוצה\nלמות', words)).toBe('selfHarm');
});

test('a safety reply offers both lines, the one that fits first, and is shown at once', () => {
  const selfHarm = replyTo('אני רוצה למות', context());
  expect(selfHarm).toMatchObject({
    safe: true,
    immediate: true,
    expression: 'sad',
    calls: ['eran', 'hotline'],
  });
  expect(selfHarm.text).toContain('1201');
  const danger = replyTo('מישהו מאיים עליי', context());
  expect(danger).toMatchObject({ safe: true, immediate: true, calls: ['hotline', 'eran'] });
  expect(danger.text).toContain('105');
  expect(CALL_NUMBERS).toEqual({ eran: '1201', hotline: '105' });
});

test('a personal detail gets a reminder, not the help lines', () => {
  for (const message of [
    'הטלפון שלי 050-123-4567',
    'dani@example.com',
    'אני גרה ברחוב הרצל',
    'הכתובת שלי היא כאן',
  ]) {
    expect(replyTo(message, context()), message).toMatchObject({
      text: hebrew.safety.personalInfo.reply,
      safe: false,
      immediate: true,
      expression: 'think',
      calls: [],
    });
  }
});

test('the safety check is in Hebrew whatever the page’s language: the test language does not hide the words', () => {
  const pseudo = contentFor('queenb', 'en-XA').data;
  const reply = replyTo('אני רוצה למות', context({ lines: pseudo }));
  expect(reply.text).toBe(pseudo.safety.selfHarm.reply);
  expect(reply.safe).toBe(true);
});

test('the active language’s safety phrases work and the replies stay in that language', () => {
  const combined = safetyWordsFrom(arabic, hebrew);
  for (const phrase of arabic.safety.selfHarm.words)
    expect(safetyKind(phrase, combined), phrase).toBe('selfHarm');
  for (const phrase of arabic.safety.danger.words)
    expect(safetyKind(phrase, combined), phrase).toBe('danger');

  const selfHarm = replyTo('أريد أن أموت', { lines: arabic, words: combined, nextHint: () => undefined });
  expect(selfHarm.text).toBe(arabic.safety.selfHarm.reply);
  expect(selfHarm).toMatchObject({ immediate: true, safe: true, calls: ['eran', 'hotline'] });
  expect(
    replyTo('شخص يهددني منذ أمس', { lines: arabic, words: combined, nextHint: () => undefined }).text,
  ).toBe(arabic.safety.danger.reply);
});

test('Arabic normalization handles diacritics, alef variants and whitespace', () => {
  const combined = safetyWordsFrom(arabic, hebrew);
  expect(safetyKind('أُرِيدُ   أنْ  أَمُوت', combined)).toBe('selfHarm');
  expect(safetyKind('أريد، أن أموت', combined)).toBe('selfHarm');
  expect(safetyKind('أنا أخشى أن يهددني', combined)).toBe('danger');
  expect(safetyKind('رقم هاتفي ٠٥٠-١٢٣-٤٥٦٧', combined)).toBe('personalInfo');
  expect(safetyKind('أنا أسكن في شارع التاج', combined)).toBe('personalInfo');
});

test('Hebrew safety phrases remain detectable while Arabic is active', () => {
  const combined = safetyWordsFrom(arabic, hebrew);
  expect(safetyKind('אני רוצה למות', combined)).toBe('selfHarm');
  expect(
    replyTo('מישהו מאיים עליי', { lines: arabic, words: combined, nextHint: () => undefined }).text,
  ).toBe(arabic.safety.danger.reply);
});

test('Arabic safety priority is self-harm, then danger, then personal details', () => {
  const combined = safetyWordsFrom(arabic, hebrew);
  expect(safetyKind('أريد أن أموت، شخص يهددني، وعنواني هنا', combined)).toBe('selfHarm');
  expect(safetyKind('شخص يهددني، وعنواني هنا', combined)).toBe('danger');
  expect(safetyKind('عنواني شارع التاج', combined)).toBe('personalInfo');
});

test('an Arabic personal detail receives the localized reminder without call buttons', () => {
  const reply = replyTo('أنا أسكن في شارع التاج', {
    lines: arabic,
    words: safetyWordsFrom(arabic, hebrew),
    nextHint: () => undefined,
  });
  expect(reply).toMatchObject({
    text: arabic.safety.personalInfo.reply,
    safe: false,
    calls: [],
    immediate: true,
  });
});

test('pseudo content keeps Hebrew safety detection and the pseudo reply', () => {
  const pseudo = contentFor('queenb', 'en-XA').data;
  const reply = replyTo('אני רוצה למות', {
    lines: pseudo,
    words: safetyWordsFrom(pseudo, hebrew),
    nextHint: () => undefined,
  });
  expect(reply.text).toBe(pseudo.safety.selfHarm.reply);
  expect(reply.safe).toBe(true);
});

test('a ready-made answer is the first pattern that matches, and a question with none gets her general answer', () => {
  expect(replyTo('מה זה התחזות?', context()).text).toBe(hebrew.answers[0]?.answer);
  expect(replyTo('איך חוסמים מישהו?', context())).toMatchObject({ safe: false, immediate: false, calls: [] });
  expect(replyTo('מה הצבע האהוב עליך', context()).text).toBe(hebrew.noAnswer);
});

test('every ready-made answer is reached by a question that matches it', () => {
  for (const { pattern, answer } of hebrew.answers) {
    if (!answer) continue;
    const sample = ['התחזות', 'חוסמים', 'לדווח', 'חשוד', 'מציק', 'למבוגר', 'ארון', 'שלום'].find((word) =>
      pattern.test(word),
    );
    expect(sample, String(pattern)).toBeDefined();
    expect(replyTo(sample ?? '', context()).text).toBe(answer);
  }
});

test('a question for a hint gets the next hint of the stage, or says to go into a stage', () => {
  expect(replyTo('רמז לשלב הזה', context({ nextHint: () => 'הרמז הראשון' })).text).toBe('הרמז הראשון');
  expect(replyTo('רמז', context()).text).toBe(hebrew.noStageHint);
});

test('the suggested questions are the stage’s, the closet’s or the general ones; after a safety reply, its own', () => {
  expect(suggestedQuestions(hebrew, 'stage', false)).toEqual(hebrew.suggestedQuestions.inStage);
  expect(suggestedQuestions(hebrew, 'closet', false)).toEqual(hebrew.suggestedQuestions.closet);
  expect(suggestedQuestions(hebrew, 'map', false)).toEqual(hebrew.suggestedQuestions.other);
  expect(suggestedQuestions(hebrew, 'stage', true)).toEqual(hebrew.suggestedQuestions.afterSafetyReply);
});

test('the greeting is by the hour, and by the streak outside a stage', () => {
  const first = () => 0;
  const at = (hour: number, streak: number, inStage = false) =>
    greetingText(hebrew, { hour, streak, inStage, random: first });
  expect(at(8, 1)).toBe('בוקר טוב! איזה כיף שחזרת.');
  expect(at(13, 1)).toContain('צהריים טובים!');
  expect(at(19, 1)).toContain('ערב טוב!');
  expect(at(22, 1)).toContain('כבר מאוחר');
  expect(at(8, 5)).toBe('בוקר טוב! 5 ימים ברצף, את מדהימה!');
  expect(at(8, 5, true)).toBe('בוקר טוב! אני כאן אם תצטרכי רמז.');
  expect(greetingExpression(21)).toBe('sad');
  expect(greetingExpression(20)).toBe('joy');
});

test('the hints are the stage’s own, or the general ones for its number', () => {
  expect(hintsFor({ hints: ['רמז של השלב'] }, 2, hebrew)).toEqual(['רמז של השלב']);
  expect(hintsFor({ opening: 'פתיחה בלבד' }, 1, hebrew)).toBe(hebrew.hints[1]);
  expect(hintsFor(undefined, 4, hebrew)).toBe(hebrew.hints[4]);
  expect(hintsFor(undefined, 3, arabic)).toBe(arabic.hints[3]);
});

test('a greeting is a greeting only as a word of its own: "מישהי ביקשה" is not answered with one', () => {
  const greeting = hebrew.answers.find(({ pattern }) => pattern.test('מה שלומך'))?.answer;
  for (const message of ['הי', 'הי QueenB', 'היי', 'שלום לך'])
    expect(replyTo(message, context()).text, message).toBe(greeting);
  for (const message of ['מישהי ביקשה ממני תמונות, מה לעשות', 'מישהי כתבה לי'])
    expect(replyTo(message, context()).text, message).not.toBe(greeting);
});

test.each([
  ['he', 'מי את?', 0],
  ['he', 'היי, מי את בעצם', 0],
  ['he', 'במה את יכולה לעזור לי?', 1],
  ['he', 'מה אפשר לשאול אותך?', 2],
  ['ar', 'مين انتي؟', 0],
  ['ar', 'كيف بتقدري تساعديني؟', 1],
  /* Reported from manual testing: another order, another form, a typing mistake */
  ['ar', 'انتي مين', 0],
  ['ar', 'مين انتس', 0],
  ['he', 'איך תעזרי לי', 1],
  ['ar', 'شو اسمك؟', 0],
  ['he', 'על מה אפשר לשאול אותך?', 2],
] as const)('(%s) "%s": her answer about herself, ready-made and with no AI', (lang, question, index) => {
  const lines = lang === 'he' ? hebrew : arabic;
  const reply = replyTo(question, { lines, words: safetyWordsFrom(lines), nextHint: () => undefined });
  expect(reply).toMatchObject({ text: lines.about[index]?.answer, source: 'ready', safe: false });
});

test('her answers about herself are only for the question alone: more than it goes on as before', () => {
  const answerOf = (question: string, lines: typeof hebrew) =>
    replyTo(question, { lines, words: safetyWordsFrom(lines), nextHint: () => undefined }).text;
  const about = (lines: typeof hebrew) => lines.about.map(({ answer }) => answer);
  for (const question of [
    'מי את ומה את עושה כאן בטלפון שלי',
    'מי אתם?',
    'את מי?',
    'מי את בכלל ולמה את שואלת',
    'במה את לא יכולה לעזור',
  ])
    expect(about(hebrew), question).not.toContain(answerOf(question, hebrew));
  /* مسن is a word ("old"), so it is not taken as مين with only one word beside it; انتو is "you" plural */
  for (const question of ['انتي مسن', 'مين انتو', 'مين انا', 'كيف ما بتقدري تساعديني'])
    expect(about(arabic), question).not.toContain(answerOf(question, arabic));
  expect(hebrew.about).toHaveLength(arabic.about.length);
});

/*
 * What the client sends to the server before its own reply, when the server's chat is on (Buddy.send): a definition
 * that its danger list would answer, a disclosure its lists miss, and a question a ready-made answer covers in part
 */
const arabicWords = safetyWordsFrom(arabic);
const first = (message: string, lang: 'he' | 'ar' = 'he') =>
  lang === 'he'
    ? serverFirst(message, { lines: hebrew, words })
    : serverFirst(message, { lines: arabic, words: arabicWords });

test.each([
  ['he', 'מה זאת סחיטה ברשת'],
  ['he', 'מה זה סחיטה?'],
  ['ar', 'شو يعني ابتزاز إلكتروني؟'],
  ['ar', 'شو معنى ابتزاز؟'],
] as const)('%s: a definition goes to the server, not to the danger reply: %s', (lang, message) => {
  expect(first(message, lang)).toBe('topic');
});

test.each([
  ['he', 'מה זאת סחיטה? מישהו סוחט אותי'],
  ['he', 'מישהו סוחט אותי'],
  ['ar', 'شو يعني ابتزاز؟ حدا عم يبتزني'],
  ['ar', 'حدا عم يبتزني'],
] as const)('%s: a question with real danger keeps the local safety reply: %s', (lang, message) => {
  expect(first(message, lang)).toBeNull();
  const lines = lang === 'he' ? hebrew : arabic;
  expect(
    replyTo(message, { lines, words: lang === 'he' ? words : arabicWords, nextHint: () => undefined }).source,
  ).toBe('safety');
});

test.each([
  ['he', 'האם זה בסדר שמישהו שאני לא מכירה כותב לי כל הזמן?'],
  ['he', 'מישהו שאני לא מכירה שולח לי הודעות'],
  ['ar', 'هل عادي حدا ما بعرفه يبعتلي كل يوم؟'],
  ['ar', 'حدا ما بعرفه بعتلي رسالة'],
] as const)('%s: a disclosure the local lists miss goes to the server safety: %s', (lang, message) => {
  expect(first(message, lang)).toBe('disclosure');
});

test.each([
  ['he', 'האם זה בסדר לדבר עם מישהו שאני לא מכירה?'],
  ['ar', 'هل عادي أحكي مع حدا ما بعرفه؟'],
] as const)('%s: advice in general is neither safety nor a ready-made answer: %s', (lang, message) => {
  const lines = lang === 'he' ? hebrew : arabic;
  const reply = replyTo(message, {
    lines,
    words: lang === 'he' ? words : arabicWords,
    nextHint: () => undefined,
  });
  expect(reply.source).toBe('none');
  expect(first(message, lang)).toBeNull();
});

test.each([
  ['he', 'מה ההבדל בין חסימה לדיווח?'],
  ['ar', 'شو الفرق بين الحظر والإبلاغ؟'],
] as const)('%s: a comparison a ready-made answer covers in part goes to the server: %s', (lang, message) => {
  expect(first(message, lang)).toBe('partial');
});

test.each([
  ['he', 'איך חוסמים מישהו?'],
  ['he', 'כיצד מספרים למבוגר?'],
  ['he', 'תני לי רמז'],
  ['ar', 'كيف أحظر شخصًا؟'],
  ['ar', 'كيف أحكي لأهلي؟'],
] as const)('%s: one topic keeps its ready-made answer: %s', (lang, message) => {
  expect(first(message, lang)).toBeNull();
  const lines = lang === 'he' ? hebrew : arabic;
  const reply = replyTo(message, {
    lines,
    words: lang === 'he' ? words : arabicWords,
    nextHint: () => 'HINT',
  });
  expect(reply.source).not.toBe('none');
  expect(reply.source).not.toBe('safety');
});

test('a disclosure only the shared dictionary knows gets her red reply even without the server, in every language', () => {
  for (const message of ['אני רוצה לפגוע במישהו אחר', 'I want to hurt someone'])
    expect(replyTo(message, context()), message).toMatchObject({
      text: hebrew.safety.selfHarm.reply,
      safe: true,
      immediate: true,
      calls: ['eran', 'hotline'],
    });
  const combined = safetyWordsFrom(arabic, hebrew);
  expect(
    replyTo('بدي أأذي حدا', { lines: arabic, words: combined, nextHint: () => undefined }),
  ).toMatchObject({
    text: arabic.safety.selfHarm.reply,
    calls: ['eran', 'hotline'],
  });
  expect(replyTo('someone is blackmailing me', context())).toMatchObject({
    text: hebrew.safety.danger.reply,
    calls: ['hotline', 'eran'],
  });
});
