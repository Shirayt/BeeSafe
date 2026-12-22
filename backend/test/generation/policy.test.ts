import { describe, expect, test } from 'vitest';
import { holdsPersonalDetail, policyProblems } from '../../src/generation/policy.ts';
import { mockUnit } from '../../src/generation/mock-provider.ts';

describe('what must not reach a provider', () => {
  test.each([
    'https://example.com/page',
    'www.school.co.il',
    'התקשרו 050-123-4567',
    '+972 50 123 4567',
    '(03) 123-4567 8',
    'اتصل على ٠٥٠١٢٣٤٥٦٧',
    'رقم الهوية ۱۲۳۴۵۶۷۸۹',
    'מספר זהות 123456789',
    'כתבו ל-dana.cohen@gmail.com',
    'ראשון: dana@בית-ספר.co.il',
    'follow @dana_real_name',
  ])('is found in %s', (text) => {
    expect(holdsPersonalDetail(text)).toBe(true);
  });

  test.each([
    'אני בן 13 ויש לי 250 חברים',
    'ב-14.03.2026 בשעה 18:05',
    'הטלפון עלה 1200 שקל',
    'שלום, מה שלומך? חשבתי על זה',
    'סיסמה חזקה: 8 תווים לפחות',
    'اشتريت لعبة بـ 50 شيكل',
  ])('is not found in %s', (text) => {
    expect(holdsPersonalDetail(text)).toBe(false);
  });
});

describe('what a draft may hold', () => {
  const unit = (change: (u: ReturnType<typeof mockUnit>) => void) => {
    const draft = mockUnit({ topic: 'נושא', ageGroup: '13-15', lang: 'he' });
    change(draft);
    return policyProblems(draft, 'he');
  };
  test('a reserved example address is fine, a real-looking one is not', () => {
    expect(unit(() => undefined)).toEqual([]);
    expect(
      unit((d) => {
        d.summary = 'כדי לשאול שאלה אפשר לכתוב לכתובת help@mail.example בכל יום';
      }),
    ).toEqual([]);
    expect(
      unit((d) => {
        d.summary = 'כדי לשאול שאלה אפשר לכתוב לכתובת help@school.org.il בכל יום';
      }),
    ).toEqual(expect.arrayContaining([{ path: 'summary', code: 'email' }]));
  });
  test('a number in Arabic-Indic digits counts like any other', () => {
    expect(
      unit((d) => {
        d.summary = 'התקשרו ٠٥٠١٢٣٤٥٦٧ היום';
      }),
    ).toEqual(expect.arrayContaining([{ path: 'summary', code: 'long-number' }]));
  });
});

describe('the language of the draft', () => {
  test.each(['he', 'ar', 'en'] as const)('a %s draft in its own language passes', (lang) => {
    expect(policyProblems(mockUnit({ topic: 'abc', ageGroup: '13-15', lang }), lang)).toEqual([]);
  });
  test('an English draft written in Hebrew is the wrong language, and so is the reverse', () => {
    const hebrew = mockUnit({ topic: 'abc', ageGroup: '13-15', lang: 'he' });
    expect(policyProblems({ ...hebrew, lang: 'en' }, 'en')).toContainEqual({
      path: 'summary',
      code: 'wrong-language',
    });
    const english = mockUnit({ topic: 'abc', ageGroup: '13-15', lang: 'en' });
    expect(policyProblems({ ...english, lang: 'he' }, 'he')).toContainEqual({
      path: 'title',
      code: 'wrong-language',
    });
  });
});

describe('the stage 3 fields a generated draft must write', () => {
  const request = { topic: 'הגרלות מזויפות', ageGroup: '13-15', lang: 'he' } as const;
  test('a complete draft has none missing', () => {
    expect(policyProblems(mockUnit(request), 'he').filter(({ code }) => code === 'missing-field')).toEqual(
      [],
    );
  });
  test('a missing sender, app, screen or chat name is sent back, with its place', () => {
    const draft = structuredClone(mockUnit(request));
    const [warning] = draft.s3.warnings;
    if (!warning) throw new Error('The mock has no warning');
    delete warning.from;
    delete warning.screen;
    warning.app = ' ';
    draft.s3.tricky = [
      { id: 'safe', from: 'נועם', app: 'messages', text: 'מחר יש אימון?', why: 'שאלה רגילה.' },
    ];
    delete draft.s3.chatName;
    expect(policyProblems(draft, 'he').filter(({ code }) => code === 'missing-field')).toEqual([
      { path: 's3.chatName', code: 'missing-field' },
      { path: 's3.warnings.0.from', code: 'missing-field' },
      { path: 's3.warnings.0.app', code: 'missing-field' },
      { path: 's3.warnings.0.screen', code: 'missing-field' },
      { path: 's3.tricky.0.screen', code: 'missing-field' },
    ]);
  });
});

describe("QueenB's lines a generated draft must write", () => {
  const request = { topic: 'abc', ageGroup: '13-15', lang: 'he' } as const;
  test('a missing opening, or a stage with no hint, is sent back with its place', () => {
    const draft = structuredClone(mockUnit(request));
    delete draft.s1.opening;
    draft.s4.opening = ' ';
    draft.s2.hints = [];
    draft.s3.hints = [' '];
    delete draft.s4.hints;
    expect(policyProblems(draft, 'he').filter(({ code }) => code === 'missing-field')).toEqual([
      { path: 's1.opening', code: 'missing-field' },
      { path: 's4.opening', code: 'missing-field' },
      { path: 's2.hints', code: 'missing-field' },
      { path: 's3.hints', code: 'missing-field' },
      { path: 's4.hints', code: 'missing-field' },
    ]);
  });
  test('one hint is enough: three to five is what the prompt aims for, not a reason to retry', () => {
    const draft = structuredClone(mockUnit(request));
    draft.s1.hints = ['בדקו מי שלח.'];
    expect(policyProblems(draft, 'he')).toEqual([]);
  });
  test('an opening in another language is sent back at the opening, and hints at the hints', () => {
    const draft = structuredClone(mockUnit(request));
    draft.s2.opening = 'Let us help sort the messages together.';
    expect(policyProblems(draft, 'he').filter(({ code }) => code === 'wrong-language')).toEqual([
      { path: 's2.opening', code: 'wrong-language' },
    ]);
    const hints = structuredClone(mockUnit(request));
    hints.s4.hints = ['Look at who is asking.', 'Notice the hurry.'];
    expect(policyProblems(hints, 'he').filter(({ code }) => code === 'wrong-language')).toEqual([
      { path: 's4.hints', code: 'wrong-language' },
    ]);
  });
  test('a long opening in the right language does not carry hints in another one', () => {
    const draft = structuredClone(mockUnit(request));
    draft.s1.opening = 'בואו נחקור יחד את הטלפון, נקרא כל הודעה בעיון ונחשוב מי באמת עומד מאחורי כל חשבון.';
    draft.s1.hints = ['Check who sent it.'];
    expect(policyProblems(draft, 'he')).toContainEqual({ path: 's1.hints', code: 'wrong-language' });
  });
  test('a hint that is only an app name passes beside hints in the language', () => {
    const draft = structuredClone(mockUnit(request));
    draft.s3.hints = ['Instagram', 'בדקו מי באמת שלח את ההודעה ולמה הוא ממהר.'];
    expect(policyProblems(draft, 'he')).toEqual([]);
  });
});
