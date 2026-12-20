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
