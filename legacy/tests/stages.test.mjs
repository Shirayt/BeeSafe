// Tests for the stage list (Content.stages in js/content/he/units.js) and what is built from it:
// the SQU stage helpers (js/shared/units.js) and the unit template's stage parts (js/shared/unit-template.js).
// Adding a game half-done fails here, with a message that says what is missing.
// Run: npm test
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

const { SQU, Content, UnitTemplate } = loadBrowserScripts(
  [
    ...I18N_SCRIPTS,
    'js/content/he/units.js',
    'js/content/he/queenb-lines.js',
    'js/shared/json-schema.js',
    'js/shared/unit-template.js',
    'js/shared/units.js',
  ],
  { ...browserGlobals(), Utils: { readSaved: () => null, readProgress: () => ({}) } },
);
const STAGES = plain(Content.stages);

test('every stage has a unique key and game id, a name, and a page that exists', () => {
  assert.ok(STAGES.length > 0);
  for (const [i, stage] of STAGES.entries()) {
    const where = `stage ${i + 1}`;
    for (const name of ['key', 'gameId', 'page', 'name', 'game', 'goal'])
      assert.equal(typeof stage[name], 'string', `${where} has no ${name}`);
    assert.match(stage.key, /^s\d+$/, `${where}: the key is where its content sits in a unit, like s1`);
    assert.match(stage.gameId, /^[a-z]+(-[a-z]+)*$/, `${where}: the game id is lowercase-with-dashes`);
    for (const page of [stage.page, ...(stage.templatePages ?? []).map((option) => option.page)])
      assert.ok(
        existsSync(new URL(`../pages/student/${page}`, import.meta.url)),
        `${where}: pages/student/${page} does not exist`,
      );
    if (stage.templatePages)
      assert.ok(
        stage.templatePages.at(-1).unit === undefined,
        `${where}: the last of templatePages must fit every unit (no unit), so every template unit has a page`,
      );
  }
  for (const name of ['key', 'gameId', 'page'])
    assert.equal(
      new Set(STAGES.map((stage) => stage[name])).size,
      STAGES.length,
      `two stages share a ${name}`,
    );
});

test('every stage has its game in the unit template, at its key, and it is required', () => {
  const { schema, games } = UnitTemplate;
  for (const stage of STAGES) {
    assert.ok(games[stage.gameId], `the template has no game "${stage.gameId}"`);
    assert.ok(
      schema.properties[stage.key].description.endsWith(games[stage.gameId].description),
      `${stage.key} is not the game "${stage.gameId}"`,
    );
    assert.ok(schema.required.includes(stage.key), `${stage.key} is not required`);
  }
  const stageKeys = Object.keys(schema.properties).filter((key) => /^s\d+$/.test(key));
  assert.deepEqual(
    stageKeys,
    STAGES.map((stage) => stage.key),
    'the template has a stage that is not in the list',
  );
});

test('a stage part says which stage it is', () => {
  assert.equal(
    UnitTemplate.schema.properties.s2.description,
    'שלב 2, משחק הפלטפורמה: מיון הודעות לדגל אדום ולבטוחות',
  );
});

test('the stage helpers follow the list', () => {
  const count = STAGES.length;
  assert.equal(SQU.STAGE_COUNT, count);
  assert.equal(SQU.isLastStage(count), true);
  assert.equal(SQU.isLastStage(1), false);
  assert.deepEqual(
    plain(SQU.STAGES),
    STAGES.map((stage, i) => ({ ...stage, n: i + 1 })),
  );
  assert.deepEqual(plain(SQU.nextStage(1)), { ...STAGES[1], n: 2 });
  assert.equal(SQU.nextStage(count), null);
  assert.deepEqual(plain(SQU.stageOfKey('s2')), { ...STAGES[1], n: 2 });
  assert.equal(SQU.stageOfKey('title'), null);
});

test('a template unit can play a stage on its own page (stagePage)', () => {
  const rich = { id: 'stranger', rich: true };
  const feed = { id: 'feed' };
  const other = { id: 'u123' };
  assert.equal(SQU.stagePage(1, rich), 'stage-1.html');
  assert.equal(SQU.stagePage(1, feed), 'stage-1-feed.html');
  assert.equal(SQU.stagePage(1, other), 'stage-1-generic.html');
  for (const unit of [rich, feed, other]) assert.equal(SQU.stagePage(2, unit), 'stage-2.html');
});

test('every stage page states its number once, and takes its stage texts from the list', () => {
  for (const stage of SQU.STAGES)
    for (const page of [stage.page, ...(stage.templatePages ?? []).map((option) => option.page)]) {
      const html = readFileSync(new URL(`../pages/student/${page}`, import.meta.url), 'utf8');
      assert.match(
        html,
        new RegExp(`<html [^>]*data-stage="${stage.n}"`),
        `${page}: no <html data-stage="${stage.n}">`,
      );
      assert.doesNotMatch(
        html,
        /<script[^>]*data-stage=/,
        `${page}: the stage number goes on <html>, not on a script`,
      );
      assert.doesNotMatch(
        html,
        /data-text="stages\.|data-i18n(-aria-label)?="stage\.(of|progress|completed)"/,
        `${page}: use data-stage-text and data-stage-path (js/shared/page-text.js), not the stage's number`,
      );
    }
});

test('every stage page has the shared top bar, <stage-header>, loaded before the texts are filled', () => {
  for (const stage of SQU.STAGES)
    for (const page of [stage.page, ...(stage.templatePages ?? []).map((option) => option.page)]) {
      const html = readFileSync(new URL(`../pages/student/${page}`, import.meta.url), 'utf8');
      const at = (text) => html.indexOf(text);
      assert.equal(html.match(/<stage-header[\s>]/g)?.length, 1, `${page}: needs one <stage-header>`);
      assert.doesNotMatch(html, /<header class="top"/, `${page}: use <stage-header>, not a copy of the bar`);
      const own = `css/pages/${page.replace('.html', '.css')}`;
      assert.ok(
        at('css/shared/stage-header.css') !== -1 && at('css/shared/stage-header.css') < at(own),
        `${page}: link css/shared/stage-header.css before ${own}`,
      );
      assert.ok(
        at('<stage-header') < at('js/shared/stage-header.js') &&
          at('js/shared/stage-header.js') < at('js/shared/page-text.js'),
        `${page}: load js/shared/stage-header.js after <stage-header> and before page-text.js`,
      );
    }
});

test('QueenB has a line on the map for every stage', () => {
  assert.equal(Content.queenb.mapLines.length, STAGES.length);
});
