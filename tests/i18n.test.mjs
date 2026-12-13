// Tests for choosing the language and for i18next's setup (js/shared/i18n.js).
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

/** Loads the language scripts as a page would, with extra Hebrew texts for the test */
function loadPage(options, texts = {}) {
  const globals = browserGlobals(options);
  const [library, , i18n] = I18N_SCRIPTS;
  const window = loadBrowserScripts([library, i18n], { ...globals, Locales: { he: { test: texts } } });
  return { I18n: window.I18n, html: globals.document.documentElement, store: globals.store };
}

const HEBREW = /[\u0590-\u05FF]/;

test('Hebrew is the default, right to left', () => {
  const { I18n, html } = loadPage({ languages: ['fr-FR', 'en'] });
  assert.equal(I18n.lang, 'he');
  assert.equal(I18n.dir, 'rtl');
  assert.deepEqual(plain(html), { lang: 'he', dir: 'rtl' });
});

test('the browser language is used when it is supported, also with a region (he-IL)', () => {
  assert.equal(loadPage({ languages: ['en-US', 'he-IL'] }).I18n.lang, 'he');
});

test('?lang= comes first and is saved for the next pages', () => {
  const page = loadPage({ search: '?lang=en-XA', saved: { sqLang: '"he"' } });
  assert.equal(page.I18n.lang, 'en-XA');
  assert.equal(page.store.sqLang, '"en-XA"');

  const next = loadPage({ saved: { sqLang: page.store.sqLang } });
  assert.equal(next.I18n.lang, 'en-XA', 'the saved choice comes before the browser language');
});

test('an unsupported or broken choice becomes Hebrew and is not saved', () => {
  const page = loadPage({ search: '?lang=xx', saved: { sqLang: '{broken' } });
  assert.equal(page.I18n.lang, 'he');
  assert.equal(page.store.sqLang, '{broken');
});

test('values and Hebrew plurals (one, two, other)', () => {
  const { I18n } = loadPage(
    {},
    {
      hello: 'שלום {{name}}',
      classes_one: 'כיתה אחת',
      classes_two: 'שתי כיתות',
      classes_other: '{{count}} כיתות',
    },
  );
  assert.equal(I18n.t('test.hello', { name: 'נועה' }), 'שלום נועה');
  assert.equal(I18n.t('test.classes', { count: 1 }), 'כיתה אחת');
  assert.equal(I18n.t('test.classes', { count: 2 }), 'שתי כיתות');
  assert.equal(I18n.t('test.classes', { count: 7 }), '7 כיתות');
});

test('values are not escaped twice: the page escapes with esc() when it builds HTML', () => {
  const { I18n } = loadPage({}, { said: '{{name}} אמרה' });
  assert.equal(I18n.t('test.said', { name: 'טל & נוי' }), 'טל & נוי אמרה');
});

test('tHtml keeps the tags of an …Html text and escapes the values', () => {
  const { I18n } = loadPage({}, { leftHtml: 'עוד <b>{{xp}} XP</b> עד "{{item}}"' });
  assert.equal(
    I18n.tHtml('test.leftHtml', { xp: 5, item: '<img onerror=x>' }),
    'עוד <b>5 XP</b> עד "&lt;img onerror=x&gt;"',
  );
});

test('a missing text is reported and shows its key', (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const { I18n } = loadPage();
  assert.equal(I18n.t('test.nothing'), 'test.nothing');
  assert.equal(error.mock.callCount(), 1);
  assert.match(error.mock.calls[0].arguments[0], /test\.nothing/);
});

test('the test language has no Hebrew, keeps {{values}}, is longer and left to right', () => {
  const { I18n, html } = loadPage({ search: '?lang=en-XA' }, { hello: 'שָׁלוֹם {{name}}', one: 'כיתה אחת' });
  const text = I18n.t('test.hello', { name: 'Noa' });
  assert.doesNotMatch(text, HEBREW);
  assert.match(text, /^\[.*Noa.*\]$/);
  assert.ok(text.length > 'שלום Noa'.length * 1.2);
  assert.equal(I18n.dir, 'ltr');
  assert.equal(html.dir, 'ltr');
  assert.deepEqual(plain(I18n.localize({ id: 'sun', list: ['אבא', 3] })), { id: 'sun', list: ['[aba~]', 3] });
});

test('localize leaves content as it is outside the test language', () => {
  const content = { title: 'שלום' };
  assert.equal(loadPage().I18n.localize(content), content);
});

test('dates and numbers follow the language', () => {
  const date = new Date(2026, 11, 13);
  assert.equal(loadPage().I18n.formatDate(date, { day: 'numeric', month: 'numeric' }), '13.12');
  assert.equal(
    loadPage({ search: '?lang=en-XA' }).I18n.formatDate(date, { day: 'numeric', month: 'numeric' }),
    '12/13',
  );
  assert.equal(loadPage().I18n.formatNumber(1234), '1,234');
});

test('sorting follows the language and counts numbers as numbers', () => {
  const { I18n } = loadPage();
  assert.deepEqual(['תלמיד 10', 'בר', 'תלמיד 2', 'אור'].sort(I18n.compare), [
    'אור',
    'בר',
    'תלמיד 2',
    'תלמיד 10',
  ]);
});

test('search ignores case, niqqud and Unicode form', () => {
  const { I18n } = loadPage();
  assert.ok(I18n.matches('שָׁלוֹם', 'שלום'));
  assert.ok(I18n.matches('Noa Levi', 'noa'));
  assert.ok(I18n.matches('Cafe\u0301', 'café'));
  assert.ok(I18n.matches('נועה', ''));
  assert.ok(!I18n.matches('נועה', 'דנה'));
});

test('a part in another language gets its own lang and dir, and one in the page language none', () => {
  const { I18n } = loadPage();
  const attributes = new Map([['lang', 'he']]);
  const element = {
    set lang(v) {
      attributes.set('lang', v);
    },
    set dir(v) {
      attributes.set('dir', v);
    },
    removeAttribute: (name) => attributes.delete(name),
  };
  I18n.markLang(element, 'en');
  assert.deepEqual(Object.fromEntries(attributes), { lang: 'en', dir: 'ltr' });
  I18n.markLang(element, 'he');
  assert.deepEqual(Object.fromEntries(attributes), {});
  assert.equal(I18n.langAttrs('en'), ' lang="en" dir="ltr"');
  assert.equal(I18n.langAttrs('he'), '');
  assert.equal(I18n.langAttrs(undefined), '');
  assert.equal(
    loadPage({ search: '?lang=en-XA' }).I18n.langAttrs('he'),
    '',
    'the test language localizes all content',
  );
});

test('arrows point to the end of the line in each reading direction', () => {
  const rtl = loadPage({ languages: ['he'] }).I18n.arrows;
  assert.equal(rtl.next, '←');
  assert.equal(rtl.nextKey, 'ArrowLeft');
  const ltr = loadPage({ search: '?lang=en-XA' }).I18n.arrows;
  assert.equal(ltr.next, '→');
  assert.equal(ltr.nextTriangle, '▶');
  assert.equal(ltr.nextKey, 'ArrowRight');
});
