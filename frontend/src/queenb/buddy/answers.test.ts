import { expect, test } from 'vitest';
import { contentFor } from '../../content/content.ts';
import { queenb as arabic } from '../../content/ar/queenb.ts';
import { queenb as hebrew } from '../../content/he/queenb.ts';
import { UNREVIEWED_DANGER_PHRASES } from '../../content/he/safety-words-unreviewed.ts';
import { unit } from '../../test/fixtures.ts';
import {
  CALL_NUMBERS,
  greetingExpression,
  greetingText,
  hintsFor,
  replyTo,
  safetyKind,
  safetyWordsFrom,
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

test('the hints: the rich unit’s, stage 4’s own, a unit’s own, and the general ones for a unit that has none', () => {
  const rich = unit({ id: 'stranger', rich: true });
  expect(hintsFor(rich, 1, hebrew)).toBe(hebrew.hints[1]);
  expect(hintsFor(rich, 4, hebrew)).toBe(hebrew.hints['stage-4']);
  const own = unit({ id: 'bully', s2: { hints: ['רמז של היחידה'] } });
  expect(hintsFor(own, 2, hebrew)).toEqual(['רמז של היחידה']);
  expect(hintsFor(own, 4, hebrew)).toBe(hebrew.otherUnits.hints[4]);
});

test('the phone investigation of a unit in the template has hints about connecting evidence, which never say where evidence is', () => {
  const linkCase = unit({ id: 'bully' });
  const feed = unit({ id: 'feed' });
  for (const lines of [hebrew, arabic]) {
    expect(hintsFor(linkCase, 1, lines)).toBe(lines.otherUnits.linkHints);
    /* "feed" plays stage 1 on a page of its own, where the clues are found, not linked */
    expect(hintsFor(feed, 1, lines)).toBe(lines.otherUnits.hints[1]);
    expect(hintsFor(linkCase, 2, lines)).toBe(lines.otherUnits.hints[2]);
    expect(lines.otherUnits.linkHints.length).toBeGreaterThan(1);
  }
  /* No hint of link mode names an app of the phone */
  const apps = /צ'אט|צ׳אט|קבוצה|התראות|דואר|גלריה|פתקים|الدردشة|المجموعة|الإشعارات|البريد|المعرض|ملاحظات/;
  for (const hint of [...hebrew.otherUnits.linkHints, ...arabic.otherUnits.linkHints])
    expect(hint).not.toMatch(apps);
});
