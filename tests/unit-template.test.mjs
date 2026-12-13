// Tests for the unit template: js/shared/unit-template.js (the schema, version and migrations),
// js/shared/units.js (problems, upgrade) and the content it relies on.
// Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';
import { renderDocs, DOCS_FILE } from '../scripts/unit-template-docs.mjs';

const { SQU, Content, UnitTemplate, JsonSchema } = loadBrowserScripts(
  [
    ...I18N_SCRIPTS,
    'js/content/he/units.js',
    'js/content/he/queenb-lines.js',
    'js/content/he/stage-1-generic.js',
    'js/content/he/stage-2.js',
    'js/content/he/stage-3.js',
    'js/content/he/stage-4.js',
    'js/content/he/stage-5.js',
    'js/shared/json-schema.js',
    'js/shared/unit-template.js',
    'js/shared/units.js',
  ],
  { ...browserGlobals(), Utils: { readSaved: () => null, readProgress: () => ({}) } },
);
const templateUnits = SQU.all().filter((unit) => !unit.rich);
const bully = () => plain(SQU.byId('bully'));

test('every ready unit in the template has no problems', () => {
  assert.ok(templateUnits.length >= 3);
  for (const unit of templateUnits) assert.deepEqual(plain(SQU.problems(unit)), [], unit.id);
});

test('the ready units keep the length limits the games need', () => {
  for (const unit of SQU.all()) {
    for (const action of [...unit.s4.helpful, ...unit.s4.harmful])
      assert.ok(action.text.length <= 25, `${unit.id}: "${action.text}" is longer than 25 characters`);
    for (const pair of unit.s5?.pairs ?? [])
      for (const side of [pair.situation, pair.response])
        assert.ok(side.split(/\s+/).length <= 6, `${unit.id}: "${side}" is longer than 6 words`);
  }
});

test('a unit saved in the old template upgrades to the new one', () => {
  const unit = bully();
  const old = plain(unit);
  delete old.templateVersion;
  old.s1.clues = old.s1.clues.map(({ text, ...clue }) => ({ ...clue, evidence: text }));
  old.s2 = { items: old.s2.messages.map(({ realFrom, ...m }) => ({ ...m, realSender: realFrom })) };
  old.s3 = {
    ...old.s3,
    opener: 'מצב פתיחה',
    rounds: old.s3.warnings.map(({ text, reply, app, ...w }) => ({
      ...w,
      them: text,
      good: reply,
      where: app,
      bad: 'x',
    })),
  };
  delete old.s3.warnings;
  const { friend, scenario, helpful, harmful } = old.s4;
  old.squad = { friendName: friend, scenario, helpful, harmful };
  old.s4 = { friend, signs: [], best: 'x', avoid: 'x' };

  const upgraded = plain(SQU.upgrade(old));
  assert.deepEqual(upgraded, unit);
  assert.deepEqual(plain(SQU.problems(upgraded)), []);
});

test('upgrade leaves a unit in the new template as it is, and never changes its input', () => {
  const unit = bully();
  const before = plain(unit);
  assert.deepEqual(plain(SQU.upgrade(unit)), before);
  assert.deepEqual(unit, before);
});

test('an old unit without a red-flag sign gets the general sign name', () => {
  const unit = bully();
  unit.s2.messages.forEach((m) => {
    delete m.sign;
    delete m.words;
  });
  unit.s2 = { items: unit.s2.messages };
  delete unit.templateVersion;
  const upgraded = SQU.upgrade(unit);
  assert.ok(upgraded.s2.messages.filter((m) => m.flag).every((m) => m.sign === 'סימן אזהרה'));
  assert.ok(upgraded.s2.messages.filter((m) => !m.flag).every((m) => m.sign === undefined));
});

/* A problem found by path and code; params, when given, must match too */
function findProblem(found, path, code, params) {
  return found.find(
    (p) =>
      p.path === path && p.code === code && (!params || JSON.stringify(p.params) === JSON.stringify(params)),
  );
}
function assertProblem(found, path, code, params) {
  assert.ok(findProblem(found, path, code, params), `expected ${path} ${code}, got ${JSON.stringify(found)}`);
}

/* upgrade only renames old fields. It must not fill in what a unit in the new template is missing,
   or a missing field would pass the check (create-unit.js upgrades Claude's unit before checking it) */
test('upgrade does not hide a missing sign in a unit already in the new template', () => {
  const unit = bully();
  const i = unit.s2.messages.findIndex((m) => m.flag);
  delete unit.s2.messages[i].sign;
  delete unit.s3.warnings[0].sign;
  const upgraded = SQU.upgrade(unit);
  assert.equal(upgraded.s2.messages[i].sign, undefined);
  assert.equal(upgraded.s3.warnings[0].sign, undefined);
  const found = plain(SQU.problems(upgraded));
  assertProblem(found, `s2.messages.${i}.sign`, 'missing-text');
  assertProblem(found, 's3.warnings.0.sign', 'missing-text');
});

/* A unit saved in the browser or written by Claude can be broken in any way. upgrade must not throw,
   because created() upgrades every saved unit and one bad unit would break the list of all units */
test('upgrade and problems do not throw on broken lists, and problems reports them', () => {
  const broken = [
    (u) => (u.s1.clues[0] = null),
    (u) => (u.s2.messages[0] = 'טקסט'),
    (u) => {
      u.s2.items = [null, 5];
      delete u.s2.messages;
    },
    (u) => {
      u.s3.rounds = [null];
      delete u.s3.warnings;
    },
    (u) => (u.squad = null),
    (u) => {
      u.squad = { helpful: [null] };
      delete u.s4.helpful;
    },
    (u) => (u.s4 = 'x'),
  ];
  for (const breakUnit of broken) {
    const unit = bully();
    /* without a version the unit counts as version 1, so the migration runs on the broken lists */
    delete unit.templateVersion;
    breakUnit(unit);
    let found;
    assert.doesNotThrow(() => (found = plain(SQU.problems(SQU.upgrade(unit)))), String(breakUnit));
    if (unit.squad !== null) assert.ok(found.length, `no problem found after ${breakUnit}`);
  }
});

/* Every problem is { path, code, params, message }: code and path are for code, message is for people */
test('every problem has a path, a known code, params and a message', () => {
  const unit = bully();
  delete unit.title;
  unit.s1.clues = unit.s1.clues.slice(0, 2);
  unit.s1.clues[0].screen = 'mail';
  unit.s2.messages.forEach((m) => (m.flag = false));
  unit.s3.story = { captions: ['א'] };
  unit.s4.helpful[0].text = 'א'.repeat(41);
  unit.s5.pairs[0].stage = 7;
  unit.extra = 1;
  delete unit.s4.harmful;
  const found = plain(SQU.problems(unit));
  assert.ok(found.length >= 9);
  for (const problem of found) {
    assert.deepEqual(
      Object.keys(problem).sort(),
      ['code', 'message', 'params', 'path'],
      JSON.stringify(problem),
    );
    assert.equal(typeof problem.path, 'string');
    assert.ok(SQU.PROBLEM_CODES.includes(problem.code), `unknown code ${problem.code}`);
    assert.equal(typeof problem.params, 'object');
    assert.ok(typeof problem.message === 'string' && problem.message.trim(), JSON.stringify(problem));
    assert.ok(
      !problem.message.includes(problem.path),
      'the message is for people and does not repeat the path',
    );
  }
});

/* The limits are where the game breaks, measured on a 360px phone: stage 4 cuts an action after 40 characters,
   a memory card holds about 44, and a certificate box about 21 */
test('problems reports text too long for its place in the game', () => {
  const unit = bully();
  unit.s4.helpful[0].text = 'א'.repeat(41);
  unit.s5.pairs[0].situation = 'א'.repeat(41);
  unit.s5.skills[0] = 'א'.repeat(21);
  const found = plain(SQU.problems(unit));
  assertProblem(found, 's4.helpful.0.text', 'too-long', { max: 40, length: 41 });
  assertProblem(found, 's5.pairs.0.situation', 'too-long', { max: 40, length: 41 });
  assertProblem(found, 's5.skills.0', 'too-long', { max: 20, length: 21 });
  assert.equal(
    findProblem(found, 's4.helpful.0.text', 'too-long').message,
    'טקסט ארוך מדי (41 תווים, עד 40)',
  );

  const atLimit = bully();
  atLimit.s4.helpful[0].text = 'א'.repeat(40);
  atLimit.s5.skills[0] = 'א'.repeat(20);
  assert.deepEqual(plain(SQU.problems(atLimit)), []);
});

test('problems reports an unknown field, and suggests the closest field name', () => {
  const unit = bully();
  unit.s3.chatname = 'מספר לא שמור';
  unit.s1.clues[0].txt = 'x';
  unit.s4.helpful[0].colour = 'x';
  unit.extra = 1;
  const found = plain(SQU.problems(unit));
  assertProblem(found, 's3.chatname', 'unknown-field', { suggestion: 'chatName' });
  assertProblem(found, 's1.clues.0.txt', 'unknown-field', { suggestion: 'text' });
  assertProblem(found, 's4.helpful.0.colour', 'unknown-field', {});
  assertProblem(found, 'extra', 'unknown-field', {});
  assert.equal(findProblem(found, 's3.chatname', 'unknown-field').message, 'שדה לא מוכר, אולי chatName?');
});

/* Claude's unit is outside input: fields the template does not have are dropped, not kept */
test('withoutUnknownFields keeps only the template fields, and never changes its input', () => {
  const unit = bully();
  unit.s3.chatname = 'x';
  unit.s2.messages[0].emoji = '🙂';
  unit.s3.story = { plea: 'x', mood: 'x' };
  unit.extra = 1;
  const before = plain(unit);
  const cleaned = plain(SQU.withoutUnknownFields(unit));
  assert.deepEqual(unit, before);
  assert.equal(cleaned.s3.chatname, undefined);
  assert.equal(cleaned.s2.messages[0].emoji, undefined);
  assert.deepEqual(cleaned.s3.story, { plea: 'x' });
  assert.equal(cleaned.extra, undefined);
  assert.deepEqual(plain(SQU.problems(cleaned)), []);
  assert.deepEqual(plain(SQU.withoutUnknownFields(bully())), bully());
});

test('problems says where each mistake is, and what kind it is', () => {
  const red = (u) => u.s2.messages.findIndex((m) => m.flag);
  const withWords = (u) => u.s2.messages.findIndex((m) => m.words);
  const cases = [
    [(u) => delete u.title, () => ['title', 'missing-text', {}]],
    [(u) => (u.s1.clues = u.s1.clues.slice(0, 2)), () => ['s1.clues', 'too-few', { min: 4, count: 2 }]],
    [
      (u) => (u.s1.clues[0].screen = 'mail'),
      () => ['s1.clues.0.screen', 'not-allowed', { allowed: ['chat', 'group', 'alerts'] }],
    ],
    [(u) => delete u.s2.messages[red(u)].sign, (u) => [`s2.messages.${red(u)}.sign`, 'missing-text', {}]],
    [
      (u) => (u.s2.messages[withWords(u)].words = 'לא בהודעה'),
      (u) => [`s2.messages.${withWords(u)}.words`, 'not-in-text', { of: 'text' }],
    ],
    [
      (u) => u.s2.messages.forEach((m) => (m.flag = false)),
      () => ['s2.messages', 'too-few-matching', { min: 3, count: 0, what: 'דגלים אדומים' }],
    ],
    [
      (u) => u.s2.messages.forEach((m) => (m.flag = true)),
      () => ['s2.messages', 'too-few-matching', { min: 3, count: 0, what: 'הודעות בטוחות' }],
    ],
    [
      (u) => (u.s2.messages[0].flag = 'yes'),
      () => ['s2.messages.0.flag', 'wrong-type', { expected: 'boolean' }],
    ],
    [(u) => delete u.s3.warnings[1].reply, () => ['s3.warnings.1.reply', 'missing-text', {}]],
    [
      (u) => (u.s3.story = { captions: ['א', 'ב'] }),
      () => ['s3.story.captions', 'too-few', { min: 5, count: 2 }],
    ],
    [(u) => (u.s3.story = 'x'), () => ['s3.story', 'missing-part', {}]],
    [(u) => (u.s4.helpful = u.s4.helpful.slice(0, 3)), () => ['s4.helpful', 'too-few', { min: 6, count: 3 }]],
    [(u) => delete u.s4.harmful, () => ['s4.harmful', 'missing-list', {}]],
    [(u) => delete u.s4.friend, () => ['s4.friend', 'missing-text', {}]],
    [(u) => (u.s5.pairs[0].stage = 7), () => ['s5.pairs.0.stage', 'not-allowed', { allowed: [1, 2, 3, 4] }]],
    [(u) => delete u.s5.skills[2], () => ['s5.skills.2', 'missing-text', {}]],
    [(u) => delete u.s5, () => ['s5', 'missing-part', {}]],
    [(u) => (u.s1.clues[0] = null), () => ['s1.clues.0', 'missing-part', {}]],
    [(u) => u.s5.skills.push('כישור נוסף'), () => ['s5.skills', 'too-many', { max: 4, count: 5 }]],
    [
      (u) => (u.templateVersion = 99),
      () => ['templateVersion', 'not-allowed', { allowed: [UnitTemplate.VERSION] }],
    ],
    [(u) => delete u.templateVersion, () => ['templateVersion', 'missing-value', {}]],
    [(u) => delete u.lang, () => ['lang', 'missing-text', {}]],
    [(u) => (u.lang = ' '), () => ['lang', 'missing-text', {}]],
  ];
  for (const [breakUnit, expected] of cases) {
    const unit = bully();
    breakUnit(unit);
    assertProblem(plain(SQU.problems(unit)), ...expected(unit));
  }
  assert.deepEqual(plain(SQU.problems(null)), [
    { path: '', code: 'missing-unit', params: {}, message: 'היחידה חסרה' },
  ]);
});

test('every general text a unit can fall back to exists', () => {
  const text = (value, name) => assert.ok(typeof value === 'string' && value.trim(), `missing ${name}`);
  const { stage1Generic, stage2, stage3, stage4, stage5, queenb } = Content;
  ['instructions', 'mission', 'endingTitle', 'endingText'].forEach((key) =>
    text(stage1Generic.otherUnits[key], `stage1Generic.otherUnits.${key}`),
  );
  text(stage2.otherUnits.cityIntro.title, 'stage2.otherUnits.cityIntro.title');
  text(stage2.otherUnits.cityIntro.text, 'stage2.otherUnits.cityIntro.text');
  text(stage2.end.key, 'stage2.end.key');
  ['chatName', 'groupName', 'lesson'].forEach((key) =>
    text(stage3.otherUnits[key], `stage3.otherUnits.${key}`),
  );
  text(stage3.otherUnits.story.afterReplay, 'stage3.otherUnits.story.afterReplay');
  assert.equal(stage3.otherUnits.story.captions.length, SQU.LIMITS.captions);
  assert.ok(stage3.otherUnits.story.alerts.length > 0);
  text(stage3.plea, 'stage3.plea');
  text(stage3.thanks, 'stage3.thanks');
  assert.equal(stage4.otherUnits.howToPlay.length, stage4.brief.howToPlay.length);
  text(stage4.otherUnits.reachFriend.title, 'stage4.otherUnits.reachFriend.title');
  text(stage4.otherUnits.lesson, 'stage4.otherUnits.lesson');
  assert.equal(stage5.otherUnits.skills.length, SQU.LIMITS.skills);
  for (const stage of [1, 2, 3, 4, 5]) assert.ok(queenb.otherUnits.hints[stage].length > 0, `hints ${stage}`);
  text(queenb.otherUnits.stageOpenings[4], 'queenb.otherUnits.stageOpenings.4');
});

/* ===== The version and its migrations ===== */

test('every unit gets the current template version, and every version has a migration step', () => {
  assert.equal(UnitTemplate.VERSION, 3);
  for (const unit of SQU.all()) assert.equal(unit.templateVersion, UnitTemplate.VERSION, unit.id);
  for (let version = 2; version <= UnitTemplate.VERSION; version++)
    assert.equal(typeof UnitTemplate.migrations[version], 'function', `no migration to version ${version}`);
});

/* Units saved after the template changed on 2026-12-12 but before versions existed have no version and the new
   shape. They count as version 1, so the step to version 2 must leave a unit in the new shape as it is */
test('a unit in the new shape without a version only gets the version', () => {
  const unit = bully();
  delete unit.templateVersion;
  assert.deepEqual(plain(SQU.upgrade(unit)), bully());
});

test('a unit from version 2 is in Hebrew, and gets lang "he"', () => {
  const unit = bully();
  delete unit.lang;
  unit.templateVersion = 2;
  assert.deepEqual(plain(SQU.upgrade(unit)), bully());
});

test('every ready unit says which language it is written in', () => {
  for (const unit of SQU.all()) assert.equal(unit.lang, 'he', unit.id);
});

test('the site fills lang, so Claude is not asked for it', () => {
  assert.equal(UnitTemplate.schema.properties.lang.readOnly, true);
});

/* A unit from a newer version of the site cannot be converted back, so it is left as it is and reported */
test('a unit from a newer template version is left as it is, and problems reports it', () => {
  const unit = { ...bully(), templateVersion: UnitTemplate.VERSION + 1, s2: { items: [] } };
  assert.deepEqual(plain(SQU.upgrade(unit)), unit);
  const found = plain(SQU.problems(SQU.upgrade(unit)));
  assertProblem(found, 'templateVersion', 'not-allowed');
});

/* ===== Everything reads the one schema ===== */

/* The games read SQU.LIMITS (stage 3 too, which is kept as its author sent it), so its shape and numbers stay */
test('SQU.LIMITS, built from the schema, has the numbers the games use', () => {
  assert.deepEqual(plain(SQU.LIMITS), {
    clues: [4, 6],
    messages: [6, 20],
    redFlags: 3,
    safeMessages: 3,
    warnings: [2, 6],
    tricky: [0, 4],
    helpful: [6, 10],
    harmful: [4, 8],
    pairs: [4, 8],
    captions: 5,
    skills: 4,
    maxLength: { action: 40, pairSide: 40, skill: 20 },
  });
  assert.deepEqual(plain(SQU.SCREENS), ['chat', 'group', 'alerts']);
});

/* The JSON shape Claude is asked for is built from the schema; it is the same as the hand-written one it replaced */
test('the example unit for Claude has exactly the fields Claude is asked to write', () => {
  const asked = (schema) => !schema.readOnly && schema['x-askClaude'] !== false;
  assert.deepEqual(plain(JsonSchema.example(UnitTemplate.schema, asked)), {
    title: '',
    summary: '',
    s1: { case: '', intro: '', clues: [{ title: '', text: '', why: '', step: '' }] },
    s2: { messages: [{ from: '', text: '', flag: true, why: '', sign: '', words: '' }] },
    s3: {
      chatName: '',
      groupName: '',
      warnings: [{ from: '', app: '', text: '', sign: '', why: '', reply: '' }],
      tricky: [{ from: '', text: '', why: '' }],
    },
    s4: { friend: '', scenario: '', helpful: [{ text: '', why: '' }], harmful: [{ text: '', why: '' }] },
    s5: { pairs: [{ situation: '', response: '', lesson: '', stage: 1 }], skills: [''] },
  });
});

test('every field in the schema says what it is for', () => {
  for (const { path, schema } of JsonSchema.fields(UnitTemplate.schema))
    if (!path.endsWith('[]')) assert.ok(schema.description?.trim(), `${path} has no description`);
});

test('the template docs are up to date (run npm run docs to update them)', async () => {
  assert.equal(readFileSync(DOCS_FILE, 'utf8'), await renderDocs());
});
