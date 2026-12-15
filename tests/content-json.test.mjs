// The units in JSON (content/he/units/), the content of the new frontend and backend.
// While the current site still plays stage 3 from js/content/he/stage-3.js, this test keeps the two copies equal.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { unitProblems } from '../shared/unit.ts';
import { loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

const dir = new URL('../content/he/units/', import.meta.url);
const units = readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => ({ name, unit: JSON.parse(readFileSync(new URL(name, dir), 'utf8')) }));

test('every unit in JSON fits the contract in shared/unit.ts', () => {
  assert.ok(units.length > 0);
  for (const { name, unit } of units) {
    assert.deepEqual(unitProblems(unit), [], name);
    assert.equal(`${unit.id}.json`, name, 'the file is named after the unit id');
  }
});

test('the time machine in stranger.json is the same as js/content/he/stage-3.js', () => {
  const added = {};
  const window = loadBrowserScripts(['js/content/he/stage-3.js'], {
    Content: { add: (lang, section, data) => (added[section] = data) },
  });
  assert.ok(window);
  // photoCaptions and otherUnits belong to the current page only (the photo from the future, units from the template)
  const { photoCaptions, otherUnits, ...legacy } = plain(added.stage3);
  assert.ok(photoCaptions && otherUnits);
  const stranger = units.find(({ unit }) => unit.id === 'stranger').unit;
  const game = stranger.games.find((g) => g.gameId === 'time-machine');
  assert.deepEqual(
    game.input,
    legacy,
    'change both, or move the change to the JSON when the old page is retired',
  );
});
