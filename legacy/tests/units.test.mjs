// Tests for choosing the active unit and for what is saved per unit: js/shared/units.js
// (curId, selectUnit, readForUnit/saveForUnit/removeForUnit, saveUnit, publish).
// Each "page load" runs units.js again over the same fake browser storage.
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

/* The parts of Utils (js/shared/utils.js) that units.js uses, over a plain object instead of localStorage */
function fakeUtils(store) {
  const readSaved = (key) => (key in store ? JSON.parse(store[key]) : null);
  const save = (key, value) => (store[key] = JSON.stringify(value));
  return {
    readSaved,
    save,
    removeSaved: (key) => delete store[key],
    readProgress: () => readSaved('sq') || {},
    saveProgress: (progress) => save('sq', progress),
  };
}
function loadPage(store, language) {
  return loadBrowserScripts(
    [
      ...I18N_SCRIPTS,
      'js/content/he/units.js',
      'js/content/he/queenb-lines.js',
      'js/shared/json-schema.js',
      'js/shared/unit-template.js',
      'js/shared/units.js',
    ],
    { ...browserGlobals(language), Utils: fakeUtils(store), crypto: globalThis.crypto },
  );
}
const saved = (store, key) => (key in store ? JSON.parse(store[key]) : undefined);

test('with no unit chosen, the active unit is "stranger"', () => {
  const { SQU, UNIT } = loadPage({});
  assert.equal(SQU.curId(), 'stranger');
  assert.equal(SQU.cur.id, 'stranger');
  assert.equal(UNIT, null);
});

test('a chosen unit is active from the next page load, not on the page that chose it', () => {
  const store = {};
  const page = loadPage(store);
  assert.equal(page.SQU.selectUnit('bully'), true);
  assert.equal(saved(store, 'sq').cur, 'bully');
  assert.equal(page.SQU.curId(), 'stranger');
  const { SQU, UNIT } = loadPage(store);
  assert.equal(SQU.cur.id, 'bully');
  assert.equal(UNIT.id, 'bully');
});

test('choosing a unit keeps the saved progress', () => {
  const store = { sq: JSON.stringify({ prog: { stranger: { 1: 120 } }, streak: 3 }) };
  loadPage(store).SQU.selectUnit('share');
  assert.deepEqual(saved(store, 'sq'), { prog: { stranger: { 1: 120 } }, streak: 3, cur: 'share' });
});

test('a unit that does not exist cannot be chosen', () => {
  const store = { sq: JSON.stringify({ cur: 'share' }) };
  assert.equal(loadPage(store).SQU.selectUnit('no-such-unit'), false);
  assert.equal(saved(store, 'sq').cur, 'share');
});

test('a saved choice of a unit that does not exist falls back to "stranger"', () => {
  for (const cur of ['no-such-unit', 42, null]) {
    const { SQU } = loadPage({ sq: JSON.stringify({ cur }) });
    assert.equal(SQU.cur.id, 'stranger', `cur: ${cur}`);
  }
});

test('a unit the teacher created can be chosen and played', () => {
  const store = {};
  const { SQU, Content } = loadPage(store);
  const unit = plain(Content.units.find((u) => u.id === 'bully'));
  delete unit.demo;
  const id = SQU.saveUnit({ ...unit, title: 'יחידה חדשה' });
  SQU.selectUnit(id);
  const page = loadPage(store);
  assert.equal(page.SQU.cur.id, id);
  assert.equal(page.SQU.cur.title, 'יחידה חדשה');
  assert.equal(page.SQU.cur.mine, 1);
  assert.equal(page.UNIT.id, id);
});

test('a created unit that is no longer valid falls back to "stranger"', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const store = {
    sqUnits: JSON.stringify([{ id: 'c1', title: 'שבורה' }]),
    sq: JSON.stringify({ cur: 'c1' }),
  };
  assert.equal(loadPage(store).SQU.cur.id, 'stranger');
  assert.equal(warn.mock.callCount(), 1);
});

test('each created unit gets its own id', () => {
  const store = {};
  const { SQU, Content } = loadPage(store);
  const unit = plain(Content.units.find((u) => u.id === 'share'));
  const ids = [SQU.saveUnit(unit), SQU.saveUnit(unit)];
  assert.notEqual(ids[0], ids[1]);
  assert.deepEqual(
    saved(store, 'sqUnits').map((u) => u.id),
    ids,
  );
});

test('the map lists the units in the language of the site', () => {
  const store = {};
  const he = loadPage(store).SQU;
  assert.deepEqual(
    he.listed().map((u) => u.id),
    he.all().map((u) => u.id),
  );
  const unit = { ...plain(he.byId('share')), lang: 'en-XA' };
  const id = he.saveUnit(unit);
  assert.ok(
    !loadPage(store)
      .SQU.listed()
      .some((u) => u.id === id),
    'not in the Hebrew list',
  );
  const test = loadPage(store, { search: '?lang=en-XA' }).SQU;
  assert.deepEqual(plain(test.listed().map((u) => u.id)), [id]);
});

test('with no units in the language of the site, the map lists the Hebrew ones', () => {
  const { SQU } = loadPage({}, { search: '?lang=en-XA' });
  assert.ok(SQU.listed().length > 0);
  assert.ok(SQU.listed().every((u) => u.lang === 'he'));
});

test('what a stage saves is kept for each unit separately', () => {
  const store = {};
  loadPage(store).SQU.saveForUnit('sqWorlds', 2);
  loadPage(store).SQU.selectUnit('bully');
  const bully = loadPage(store).SQU;
  assert.equal(bully.readForUnit('sqWorlds'), null);
  bully.saveForUnit('sqWorlds', 1);
  assert.deepEqual(saved(store, 'sqWorlds'), { stranger: 2, bully: 1 });
});

test('resetting a unit removes only what was saved for that unit', () => {
  const store = { sqWorlds: JSON.stringify({ stranger: 2, bully: 1 }), sq: JSON.stringify({ cur: 'bully' }) };
  loadPage(store).SQU.removeForUnit('sqWorlds');
  assert.deepEqual(saved(store, 'sqWorlds'), { stranger: 2 });
});

test('a value saved before units could be switched belongs to "stranger" and moves to the new key', () => {
  const caseFile = { cards: [], links: [] };
  const store = {
    sqW: '3',
    sqCaseConnectionsV3: JSON.stringify(caseFile),
    sq: JSON.stringify({ cur: 'bully' }),
  };
  const { SQU } = loadPage(store);
  assert.equal(SQU.readForUnit('sqWorlds'), null);
  assert.equal(SQU.readForUnit('sqCase'), null);
  SQU.saveForUnit('sqWorlds', 1);
  assert.deepEqual(saved(store, 'sqWorlds'), { stranger: 3, bully: 1 });
  assert.equal(saved(store, 'sqW'), undefined);

  SQU.selectUnit('stranger');
  const stranger = loadPage(store).SQU;
  assert.equal(stranger.readForUnit('sqWorlds'), 3);
  assert.deepEqual(plain(stranger.readForUnit('sqCase')), caseFile);
  stranger.removeForUnit('sqCase');
  assert.equal(saved(store, 'sqCaseConnectionsV3'), undefined);
  assert.deepEqual(saved(store, 'sqCase'), {});
});

test('publishing adds the unit to the top of the educator feed and keeps what was there', () => {
  const store = { sqFeed: JSON.stringify({ thx: { p1: true }, save: {}, mine: [{ id: 'old' }] }) };
  const { SQU, Content } = loadPage(store);
  SQU.publish({ ...plain(Content.units.find((u) => u.id === 'share')), id: 'c5' }, { classes: 2 });
  const feed = saved(store, 'sqFeed');
  assert.deepEqual(feed.thx, { p1: true });
  assert.deepEqual(
    feed.mine.map((post) => post.unit ?? post.id),
    ['c5', 'old'],
  );
  assert.equal(feed.mine[0].classes, 2);
});

test('a feed saved in a broken shape is read as empty parts, not as an error', () => {
  for (const sqFeed of ['"text"', '[]', JSON.stringify({ thx: 1, save: null, mine: { id: 'x' } })]) {
    assert.deepEqual(plain(loadPage({ sqFeed }).SQU.readFeed()), { thx: {}, save: {}, mine: [] }, sqFeed);
  }
});
