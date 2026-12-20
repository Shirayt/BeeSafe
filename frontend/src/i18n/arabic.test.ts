// Arabic (locales/ar.json): chosen like any language of the site, read right to left, with Arabic plurals and the
// digits 0–9. The texts test (test/texts.test.ts) checks that it has every key with the same {{values}} as Hebrew
import { afterEach, describe, expect, test, vi } from 'vitest';
import { intlLocale } from './format.ts';
import { createI18n, createLoginI18n } from './i18n.ts';
import { ARABIC, LANG_STORAGE_KEY } from './languages.ts';
import ar from './locales/ar.json';
import he from './locales/he.json';

const visit = (search: string) => {
  window.history.replaceState(null, '', `/${search}`);
};

afterEach(() => {
  visit('');
});

type Texts = Record<string, unknown>;
const flatten = (texts: Texts, prefix = ''): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value as Texts, `${prefix}${key}.`),
  );
const ARABIC_FORMS = ['few', 'many', 'one', 'other', 'two', 'zero'];
const HEBREW_LETTER = /[֐-׿]/;
const ARABIC_INDIC_DIGIT = /[٠-٩۰-۹]/;

describe('choosing Arabic', () => {
  test('?lang=ar shows the site in Arabic, right to left, and is kept for the next visits', () => {
    visit('?lang=ar');
    const i18n = createI18n();
    expect(i18n.resolvedLanguage).toBe(ARABIC);
    expect(document.documentElement.lang).toBe(ARABIC);
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe(ARABIC);
    visit('');
    expect(createI18n().resolvedLanguage).toBe(ARABIC);
  });

  test('an Arabic browser, also with a region (ar-IL), gets Arabic', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-IL', 'he']);
    expect(createI18n().resolvedLanguage).toBe(ARABIC);
  });

  test('Hebrew → Arabic → Hebrew changes the texts and <html lang dir>, and Hebrew stays as it was', () => {
    const i18n = createI18n({ lng: 'he' });
    const hebrew = i18n.t('phoneInvestigation.board.cardsTitle');
    void i18n.changeLanguage(ARABIC);
    expect(i18n.t('phoneInvestigation.board.cardsTitle')).toBe('الأدلة التي جمعتِها');
    expect(document.documentElement.lang).toBe(ARABIC);
    expect(document.documentElement.dir).toBe('rtl');
    void i18n.changeLanguage('he');
    expect(i18n.t('phoneInvestigation.board.cardsTitle')).toBe(hebrew);
    expect(hebrew).toBe(he.phoneInvestigation.board.cardsTitle);
    expect(document.documentElement.lang).toBe('he');
  });
});

describe('Arabic texts', () => {
  test('{{values}} are filled in', () => {
    const i18n = createI18n({ lng: ARABIC });
    expect(i18n.t('stage.of', { n: 2, total: 4 })).toBe('المرحلة 2 من 4');
    expect(i18n.t('phoneInvestigation.board.wellDone', { answer: 'X' })).toBe('أحسنتِ! X');
  });

  test('all six plural forms: 0, 1, 2, 3–10, 11–99 and 100', () => {
    const i18n = createI18n({ lng: ARABIC });
    const photos = ar.phoneInvestigation.phone;
    const cases: [number, string][] = [
      [0, photos.photos_zero],
      [1, photos.photos_one],
      [2, photos.photos_two],
      [3, photos.photos_few],
      [10, photos.photos_few],
      [11, photos.photos_many],
      [99, photos.photos_many],
      [100, photos.photos_other],
    ];
    for (const [count, text] of cases)
      expect(i18n.t('phoneInvestigation.phone.photos', { count })).toBe(
        text.replace('{{count}}', String(count)),
      );
    expect(i18n.t('phoneInvestigation.phone.photos', { count: 2 })).toBe('صورتان');
    expect(i18n.t('phoneInvestigation.phone.photos', { count: 11 })).toBe('11 صورة');
  });

  test('every plural text has the six Arabic forms', () => {
    const plural = /_(zero|one|two|few|many|other)$/;
    const bases = new Set(
      flatten(he)
        .map(([key]) => key)
        .filter((key) => plural.test(key))
        .map((key) => key.replace(plural, '')),
    );
    const arabic = flatten(ar).map(([key]) => key);
    for (const base of bases) {
      const forms = arabic.filter((key) => key.replace(plural, '') === base && key !== base);
      expect(forms.map((key) => key.slice(base.length + 1)).sort(), base).toEqual(ARABIC_FORMS);
    }
  });

  test('numbers and dates are written with the digits 0–9', () => {
    const i18n = createI18n({ lng: ARABIC });
    const xp = i18n.t('common.xp', { xp: 1250 });
    expect(xp).toBe(`${new Intl.NumberFormat('ar-u-nu-latn').format(1250)} XP`);
    expect(xp).not.toMatch(ARABIC_INDIC_DIGIT);
    const date = new Intl.DateTimeFormat(intlLocale(ARABIC), { day: 'numeric', month: 'numeric' }).format(
      new Date(2026, 11, 23),
    );
    expect(date).toMatch(/23/);
    expect(date).not.toMatch(ARABIC_INDIC_DIGIT);
    expect(new Intl.NumberFormat(intlLocale(ARABIC), { style: 'percent' }).format(0.42)).toMatch(/42/);
  });

  test('Hebrew numbers are as before', () => {
    expect(createI18n({ lng: 'he' }).t('common.xp', { xp: 1250 })).toBe('1,250 XP');
    expect(intlLocale('he')).toBe('he');
  });

  test('no Hebrew, except the name of the language Hebrew', () => {
    const withHebrew = flatten(ar)
      .filter(([, text]) => HEBREW_LETTER.test(text))
      .map(([key]) => key);
    expect(withHebrew).toEqual(['login.he', 'teacherShell.lang.he']);
  });

  test('the same tags as Hebrew', () => {
    const tags = (text: string) => (text.match(/<[^>]*>/g) ?? []).join();
    const arabic = new Map(flatten(ar));
    for (const [key, text] of flatten(he))
      if (arabic.has(key)) expect(tags(arabic.get(key) ?? ''), key).toBe(tags(text));
  });

  test('the login page in Arabic shows the login texts of locales/ar.json, right to left', () => {
    const login = createLoginI18n('ar');
    for (const key of Object.keys(ar.login) as (keyof typeof ar.login)[])
      expect(login.t(`login.${key}`), key).toBe(ar.login[key]);
    expect(login.dir()).toBe('rtl');
  });
});
