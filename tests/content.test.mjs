// Tests for the learning content per language (js/shared/content.js).
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts } from '../scripts/load-browser-scripts.mjs';

/** A page in the given language, with Hebrew and English interface texts, and content.js loaded */
function loadPage(options) {
  const [library, , i18n, content] = I18N_SCRIPTS;
  return loadBrowserScripts([library, i18n, content], {
    ...browserGlobals(options),
    Locales: { he: {}, en: {} },
  });
}

const HEBREW = /[֐-׿]/;

test('a section in the active language is used when there is one', () => {
  const { Content } = loadPage({ languages: ['en'] });
  Content.add('he', 'story', { title: 'הזר' });
  Content.add('en', 'story', { title: 'The stranger' });
  assert.equal(Content.story.title, 'The stranger');
});

test('a section missing in the active language falls back to Hebrew, as a whole', () => {
  const { Content } = loadPage({ languages: ['en'] });
  Content.add('he', 'story', { title: 'הזר', friend: 'מאיה' });
  Content.add('en', 'other', { title: 'Other' });
  assert.equal(Content.story.title, 'הזר');
  assert.equal(Content.story.friend, 'מאיה');
});

test('langOf tells which language a section came in, for marking it with lang and dir', () => {
  const { Content } = loadPage({ languages: ['en'] });
  Content.add('he', 'story', { title: 'הזר' });
  Content.add('he', 'other', { title: 'אחר' });
  Content.add('en', 'other', { title: 'Other' });
  assert.equal(Content.langOf('story'), 'he');
  assert.equal(Content.langOf('other'), 'en');
  assert.equal(Content.langOf('missing'), undefined);
});

test('a section is the same object on every read, so a change to it is kept', () => {
  const { Content } = loadPage({ languages: ['he'] });
  Content.add('he', 'story', { seen: [] });
  Content.story.seen.push(1);
  assert.equal(Content.story.seen.length, 1);
});

test('a text path is read through the sections, as data-text reads it', () => {
  const { Content } = loadPage({ languages: ['he'] });
  Content.add('he', 'stage9', { brief: { title: 'כותרת' } });
  const read = (path) => path.split('.').reduce((node, key) => node?.[key], Content);
  assert.equal(read('stage9.brief.title'), 'כותרת');
  assert.equal(read('stage9.brief.missing'), undefined);
});

test('in the test language the content has no Hebrew, and ids, numbers and patterns stay', () => {
  const { Content } = loadPage({ search: '?lang=en-XA' });
  Content.add('he', 'topics', [{ label: 'בריונות', unitId: 'bully', words: /בריונ/, count: 3 }]);
  const [topic] = Content.topics;
  assert.doesNotMatch(topic.label, HEBREW);
  assert.equal(topic.unitId, 'bully');
  assert.equal(topic.count, 3);
  assert.ok(topic.words.test('בריונות'), 'a RegExp is kept as it is');
});

test('a section with no Hebrew and none in the active language is an error', () => {
  const { Content } = loadPage({ languages: ['he'] });
  Content.add('en', 'only', { title: 'Only English' });
  assert.throws(() => Content.only, /"only" has no content/);
});

test('add is not listed as a section', () => {
  const { Content } = loadPage({ languages: ['he'] });
  Content.add('he', 'story', {});
  assert.deepEqual(Object.keys(Content), ['story']);
});
