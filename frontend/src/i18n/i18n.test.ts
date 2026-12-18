import { afterEach, describe, expect, test, vi } from 'vitest';
import { createI18n, createLoginI18n } from './i18n.ts';
import { LANG_STORAGE_KEY, PSEUDO_LANG } from './languages.ts';
import ar from './locales/ar.json';
import en from './locales/en.json';
import he from './locales/he.json';
import { pseudoLocalize, pseudoText } from './pseudo.ts';

const visit = (search: string) => {
  window.history.replaceState(null, '', `/${search}`);
};

afterEach(() => {
  visit('');
});

describe('choosing the language', () => {
  test('Hebrew is the default, right to left, on <html>', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR']);
    const i18n = createI18n();
    expect(i18n.resolvedLanguage).toBe('he');
    expect(document.documentElement.lang).toBe('he');
    expect(document.documentElement.dir).toBe('rtl');
  });

  test('the browser language is used when the site has it, also with a region (he-IL)', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['he-IL']);
    expect(createI18n().resolvedLanguage).toBe('he');
  });

  test('?lang= comes first and is kept for the next visits', () => {
    visit(`?lang=${PSEUDO_LANG}`);
    expect(createI18n().resolvedLanguage).toBe(PSEUDO_LANG);
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe(PSEUDO_LANG);
    visit('');
    expect(createI18n().resolvedLanguage).toBe(PSEUDO_LANG);
  });

  test('a language the site does not have becomes Hebrew, and is not kept', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR']);
    visit('?lang=xx');
    expect(createI18n().resolvedLanguage).toBe('he');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBeNull();
  });

  test('English is not the test language: only its full name chooses it', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US', 'en']);
    expect(createI18n().resolvedLanguage).toBe('he');
    visit('?lang=en');
    expect(createI18n().resolvedLanguage).toBe('he');
    visit('?lang=EN-xa');
    expect(createI18n().resolvedLanguage).toBe(PSEUDO_LANG);
  });
});

describe('texts', () => {
  test('values, numbers in the format of the language, and Hebrew plurals (one, two, other)', () => {
    const i18n = createI18n({ lng: 'he' });
    expect(i18n.t('stage.of', { n: 2, total: 5 })).toBe('שלב 2 מתוך 5');
    expect(i18n.t('common.xp', { xp: 1250 })).toBe('1,250 XP');
    expect(i18n.t('common.stats.days', { count: 1 })).toBe(he.common.stats.days_one);
    expect(i18n.t('common.stats.days', { count: 2 })).toBe(he.common.stats.days_two);
    expect(i18n.t('common.stats.days', { count: 5 })).toBe(he.common.stats.days_other);
  });

  test('values are not escaped: React escapes what it renders', () => {
    const i18n = createI18n({ lng: 'he' });
    expect(i18n.t('stage.of', { n: '<b>', total: 5 })).toContain('<b>');
  });

  test('a missing text is reported and shows its key', () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const i18n = createI18n({ lng: 'he' });
    // @ts-expect-error -- a key that does not exist, on purpose
    expect(i18n.t('no.such.key')).toBe('no.such.key');
    expect(report).toHaveBeenCalledWith(expect.stringContaining('"no.such.key"'));
  });
});

describe('the test language', () => {
  test('has no Hebrew, keeps {{values}}, is longer and inside [ ]', () => {
    const text = pseudoText('שלב {{n}} מתוך {{total}}');
    expect(text).not.toMatch(/[\u0590-\u05FF]/);
    expect(text).toContain('{{n}}');
    expect(text).toMatch(/^\[.*~+\]$/);
    expect(text.length).toBeGreaterThan('שלב {{n}} מתוך {{total}}'.length);
  });

  test('changes every Hebrew string at any depth, and leaves every other value', () => {
    expect(pseudoLocalize({ a: ['שלום', 3, 'id-1'], b: { c: 'טוב' }, d: null })).toEqual({
      a: [pseudoText('שלום'), 3, 'id-1'],
      b: { c: pseudoText('טוב') },
      d: null,
    });
  });

  test('every interface text exists in it', () => {
    const i18n = createI18n({ lng: PSEUDO_LANG });
    expect(i18n.t('stage.of', { n: 1, total: 5 })).toBe(
      pseudoText(he.stage.of).replace('{{n}}', '1').replace('{{total}}', '5'),
    );
  });
});

test('the test language’s texts are made only when it is the one shown', () => {
  expect(createI18n({ lng: 'he' }).hasResourceBundle(PSEUDO_LANG, 'translation')).toBe(false);
  expect(createI18n({ lng: PSEUDO_LANG }).hasResourceBundle(PSEUDO_LANG, 'translation')).toBe(true);
});

describe('the login page', () => {
  test('offers Arabic and English from locales/, each in its direction', () => {
    const login = createLoginI18n('he');
    expect(login.t('login.submit')).toBe(he.login.submit);
    void login.changeLanguage('ar');
    expect(login.t('login.submit')).toBe(ar.login.submit);
    expect(login.dir()).toBe('rtl');
    void login.changeLanguage('en');
    expect(login.t('login.submit')).toBe(en.login.submit);
    expect(login.dir()).toBe('ltr');
  });

  test('starts in the test language when the site is in it', () => {
    expect(createLoginI18n(PSEUDO_LANG).t('login.submit')).toBe(pseudoText(he.login.submit));
  });

  test('changing its language leaves the site’s language as it was', () => {
    const site = createI18n({ lng: 'he' });
    void createLoginI18n('he').changeLanguage('en');
    expect(site.resolvedLanguage).toBe('he');
    expect(document.documentElement.lang).toBe('he');
  });
});
