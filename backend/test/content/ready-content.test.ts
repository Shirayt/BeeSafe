import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  DEFAULT_UNIT_ID,
  DEFAULT_LANG,
  problemsOfBeeKingdom,
  problemsOfPhoneCase,
  problemsOfSwarm,
  type Swarm,
  type PhoneCase,
} from '@beesafe/shared';
import { parseRichUnit, parseUnit } from '@beesafe/shared/legacy';
import { expect, test } from 'vitest';
import { ContentError, loadReadyContent } from '../../legacy/content/ready-content.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

test('every ready-made unit fits the unit template, and none has an author', () => {
  expect(content.units.length).toBeGreaterThanOrEqual(4);
  for (const { unit, createdBy, createdAt } of content.units) {
    expect(unit.rich === true ? parseRichUnit(unit).ok : parseUnit(unit).ok, unit.id).toBe(true);
    expect([createdBy, createdAt]).toEqual([null, null]);
  }
});

test('the default unit, which a player sees before choosing one, is a ready-made unit in the default language', () => {
  expect(content.units.find(({ unit }) => unit.id === DEFAULT_UNIT_ID)?.unit.lang).toBe(DEFAULT_LANG);
});

test('a sample post is as old as its daysAgo says, counted from when the content is read', async () => {
  const now = new Date('2026-12-14T08:00:00.000Z');
  const { feedPosts } = await loadReadyContent(undefined, () => now);
  expect(feedPosts.length).toBeGreaterThanOrEqual(1);
  for (const post of feedPosts) {
    expect(post.createdBy).toBeNull();
    expect(Date.parse(post.createdAt)).toBeLessThanOrEqual(now.getTime());
    expect('daysAgo' in post).toBe(false);
  }
  expect(feedPosts.find(({ id }) => id === 'p1')?.createdAt).toBe('2026-12-12T08:00:00.000Z');
});

/* A folder of content from the lists given: in Hebrew, and in other languages if given */
async function contentFolder(
  units: unknown,
  posts: unknown = [],
  others: Record<string, { units: unknown; posts?: unknown }> = {},
): Promise<string> {
  const dir = await temporaryFolder();
  for (const [lang, files] of Object.entries({ he: { units, posts }, ...others })) {
    await mkdir(join(dir, lang));
    await writeFile(join(dir, lang, 'units.json'), JSON.stringify(files.units));
    await writeFile(join(dir, lang, 'feed-posts.json'), JSON.stringify(files.posts ?? []));
  }
  return dir;
}

/* A sample post as feed-posts.json writes it: with daysAgo, and without the fields given when it is read */
const [firstPost] = content.feedPosts;
if (!firstPost) throw new Error('backend/content has no sample post');
const { createdAt: _createdAt, createdBy: _createdBy, ...samplePost } = firstPost;
const post = { ...samplePost, unitId: null, daysAgo: 1 };

test('reads a folder of content in the same way', async () => {
  const dir = await contentFolder([{ ...newUnit(), id: 'one' }], [post]);
  const loaded = await loadReadyContent(dir);
  expect(loaded.units.map(({ unit }) => unit.id)).toEqual(['one']);
  expect(loaded.feedPosts).toHaveLength(1);
});

test.each([
  [
    'a unit that does not fit the template',
    [{ ...newUnit(), id: 'one', title: ' ' }],
    [],
    /unit 0 does not fit[\s\S]*title: missing-text/,
  ],
  ['a unit without an ID', [newUnit()], [], /unit 0 has no "id"/],
  ['a unit in another language', [{ ...newUnit(), id: 'one', lang: 'en' }], [], /is in "en", not in "he"/],
  [
    'two units with one ID',
    [
      { ...newUnit(), id: 'one' },
      { ...newUnit(), id: 'one' },
    ],
    [],
    /Two units .* "one"/,
  ],
  ['a post in another shape', [], [{ ...post, classes: 'many' }], /classes/],
  [
    'a post about a unit that does not exist',
    [],
    [{ ...post, unitId: 'nope' }],
    /unit "nope", which does not exist/,
  ],
])('stops on %s, and says where', async (_name, units, posts, message) => {
  await expect(loadReadyContent(await contentFolder(units, posts))).rejects.toThrow(message);
  await expect(loadReadyContent(await contentFolder(units, posts))).rejects.toThrow(ContentError);
});

const HEBREW = /[֐-׿]/;

test('every ready-made unit and sample post has an Arabic translation, with no Hebrew left in it', () => {
  const arabic = content.unitTranslations.filter(({ unit }) => unit.lang === 'ar');
  expect(arabic.map(({ unit }) => unit.id)).toEqual(content.units.map(({ unit }) => unit.id));
  for (const { unit } of arabic) expect(JSON.stringify(unit), unit.id).not.toMatch(HEBREW);
  const posts = content.postTranslations.filter(({ lang }) => lang === 'ar');
  expect(posts.map(({ id }) => id)).toEqual(content.feedPosts.map(({ id }) => id));
  for (const { id, text } of posts) expect(JSON.stringify(text), id).not.toMatch(HEBREW);
});

test('a unit in another language with the ID of a Hebrew one is its translation, not a unit of its own', async () => {
  const unit = { ...newUnit(), id: 'one' };
  const translated = { ...structuredClone(unit), lang: 'ar', title: 'وحدة' };
  const loaded = await loadReadyContent(await contentFolder([unit], [], { ar: { units: [translated] } }));
  expect(loaded.units.map((record) => record.unit.lang)).toEqual(['he']);
  expect(loaded.unitTranslations.map((record) => [record.unit.id, record.unit.title])).toEqual([
    ['one', 'وحدة'],
  ]);
});

test('a sample post in another language translates only its texts', async () => {
  const translated = { ...post, title: 'عنوان' };
  const loaded = await loadReadyContent(
    await contentFolder([], [post], { ar: { units: [], posts: [translated] } }),
  );
  expect(loaded.feedPosts).toHaveLength(1);
  expect(loaded.postTranslations.map(({ id, lang, text }) => [id, lang, text.title])).toEqual([
    [post.id, 'ar', 'عنوان'],
  ]);
});

test.each([
  ['changes a value that is not a text', (unit: Record<string, unknown>) => ({ ...unit, n: 9 })],
  [
    'moves a message to another screen',
    (unit: Record<string, unknown>) => {
      const moved = structuredClone(unit) as { s3: { tricky: { screen?: string }[] } };
      const [first] = moved.s3.tricky;
      if (first) first.screen = first.screen === 'chat' ? 'group' : 'chat';
      return moved;
    },
  ],
])('stops on a translated unit that %s', async (_name, change) => {
  const unit = { ...newUnit(), id: 'one', n: 1 };
  const translated = change({ ...structuredClone(unit), lang: 'ar' });
  await expect(
    loadReadyContent(await contentFolder([unit], [], { ar: { units: [translated] } })),
  ).rejects.toThrow(/not a faithful translation/);
});

test('stops on a translated post that changes its tags', async () => {
  const translated = { ...post, tags: ['bullying'] };
  await expect(
    loadReadyContent(await contentFolder([], [post], { ar: { units: [], posts: [translated] } })),
  ).rejects.toThrow(/changes more than the texts/);
});

test('stops on a post tag that is not a topic ID', async () => {
  await expect(loadReadyContent(await contentFolder([], [{ ...post, tags: ['התחזות'] }]))).rejects.toThrow(
    ContentError,
  );
});

/* Phone cases (stage 1): one file per unit in a language's phone-cases folder, named by the unit's ID */
const hebrewCase = JSON.parse(
  await readFile(new URL('../../legacy/data/he/phone-cases/stranger.json', import.meta.url), 'utf8'),
) as PhoneCase;
const arabicCase = JSON.parse(
  await readFile(new URL('../../legacy/data/ar/phone-cases/stranger.json', import.meta.url), 'utf8'),
) as PhoneCase;

async function writeCases(dir: string, lang: string, cases: Record<string, unknown>): Promise<void> {
  await mkdir(join(dir, lang, 'phone-cases'), { recursive: true });
  for (const [unitId, phoneCase] of Object.entries(cases))
    await writeFile(join(dir, lang, 'phone-cases', `${unitId}.json`), JSON.stringify(phoneCase));
}

/** A unit "one" in Hebrew and in Arabic, with the cases given for each */
async function folderWithCases(he: Record<string, unknown>, ar: Record<string, unknown>): Promise<string> {
  const unit = { ...newUnit(), id: 'one' };
  const dir = await contentFolder([unit], [], {
    ar: { units: [{ ...structuredClone(unit), lang: 'ar', title: 'وحدة' }] },
  });
  await writeCases(dir, 'he', he);
  await writeCases(dir, 'ar', ar);
  return dir;
}

test('every ready-made unit that has a phone case has it in each language it is played in, and the cases fit the template', () => {
  const withCase = new Set(content.phoneCases.map(({ unitId }) => unitId));
  expect([...withCase].sort()).toEqual(['missing-package', 'stranger']);
  for (const unitId of withCase)
    for (const lang of ['he', 'ar']) {
      const found = content.phoneCases.find((each) => each.unitId === unitId && each.lang === lang);
      expect(found, `${unitId} in ${lang}`).toBeDefined();
      expect(problemsOfPhoneCase(found?.phoneCase)).toEqual([]);
    }
});

test('reads the phone cases of a unit in each language', async () => {
  const loaded = await loadReadyContent(await folderWithCases({ one: hebrewCase }, { one: arabicCase }));
  expect(loaded.phoneCases.map(({ unitId, lang }) => `${unitId}/${lang}`)).toEqual(['one/he', 'one/ar']);
});

test('a unit with no case, and a language with no folder of cases, are fine', async () => {
  const loaded = await loadReadyContent(await folderWithCases({}, {}));
  expect(loaded.phoneCases).toEqual([]);
});

test.each([
  [
    'a case that does not fit the template',
    () => folderWithCases({ one: { ...hebrewCase, items: [] } }, { one: arabicCase }),
    /phone-cases[\\/]one\.json does not fit the phone case template/,
  ],
  [
    'a case for a unit that is not in the language',
    () => folderWithCases({ other: hebrewCase }, {}),
    /other\.json is for a unit that is not in/,
  ],
  [
    'a unit in Arabic whose case is only in Hebrew',
    () => folderWithCases({ one: hebrewCase }, {}),
    /unit "one" is in ar, but its phone case is not/,
  ],
  [
    'a case only in Arabic, with none in Hebrew, its original language',
    () => folderWithCases({}, { one: arabicCase }),
    /has a phone case, but not in he/,
  ],
  [
    'an Arabic case that changes more than the texts (a link to another clue)',
    () => {
      const changed = structuredClone(arabicCase);
      const [first] = changed.connections;
      if (first) first.a = 'dani-photo';
      return folderWithCases({ one: hebrewCase }, { one: changed });
    },
    /not a faithful translation[\s\S]*connections\.0\.a/,
  ],
])('stops on %s, and says where', async (_name, folder, message) => {
  await expect(loadReadyContent(await folder())).rejects.toThrow(message);
  await expect(loadReadyContent(await folder())).rejects.toThrow(ContentError);
});

test('a unit played on the investigation page (rich) must have its phone case in each of its languages', async () => {
  const rich = content.units.find(({ unit }) => unit.id === 'missing-package')?.unit;
  if (!rich) throw new Error('no missing-package unit');
  const make = async () => {
    const he = { ...structuredClone(rich), id: 'one' };
    return contentFolder([he], [], {
      ar: { units: [{ ...structuredClone(he), lang: 'ar', title: 'وحدة' }] },
    });
  };
  const caseOfPackage = (lang: string) =>
    content.phoneCases.find(({ unitId, lang: l }) => unitId === 'missing-package' && l === lang)?.phoneCase;
  const none = await make();
  await expect(loadReadyContent(none)).rejects.toThrow(
    /unit "one" \(he\) is played on the phone investigation page/,
  );
  const onlyHebrew = await make();
  await writeCases(onlyHebrew, 'he', { one: caseOfPackage('he') });
  await expect(loadReadyContent(onlyHebrew)).rejects.toThrow(
    /unit "one" \(ar\) is played on the phone investigation page/,
  );
  const both = await make();
  await writeCases(both, 'he', { one: caseOfPackage('he') });
  await writeCases(both, 'ar', { one: caseOfPackage('ar') });
  /* A rich unit has no stage 2 of its own either */
  await expect(loadReadyContent(both)).rejects.toThrow(/unit "one" \(he\) has no stage 2 of its own/);
  await writeKingdoms(both, 'he', { one: hebrewKingdom });
  await expect(loadReadyContent(both)).rejects.toThrow(/unit "one" \(ar\) has no stage 2 of its own/);
  await writeKingdoms(both, 'ar', { one: arabicKingdom });
  await expect(loadReadyContent(both)).resolves.toBeDefined();
});

const kingdomOf = (unitId: string, lang: string) => {
  const found = content.beeKingdoms.find((each) => each.unitId === unitId && each.lang === lang);
  if (!found) throw new Error(`No Bee Kingdom for ${unitId} in ${lang}`);
  return structuredClone(found.beeKingdom);
};
const swarmOf = (unitId: string, lang: string) => {
  const found = content.swarms.find((each) => each.unitId === unitId && each.lang === lang);
  if (!found) throw new Error(`No Swarm for ${unitId} in ${lang}`);
  return structuredClone(found.swarm);
};
const hebrewKingdom = kingdomOf('missing-package', 'he');
const arabicKingdom = kingdomOf('missing-package', 'ar');

async function writeKingdoms(dir: string, lang: string, kingdoms: Record<string, unknown>): Promise<void> {
  await mkdir(join(dir, lang, 'time-machines'), { recursive: true });
  for (const id of Object.keys(kingdoms))
    await writeFile(
      join(dir, lang, 'time-machines', id + '.json'),
      JSON.stringify(content.timeMachines.find((m) => m.lang === lang)?.timeMachine),
    );
  await mkdir(join(dir, lang, 'swarms'), { recursive: true });
  for (const id of Object.keys(kingdoms))
    await writeFile(
      join(dir, lang, 'swarms', id + '.json'),
      JSON.stringify(swarmOf('missing-package', lang)),
    );
  await mkdir(join(dir, lang, 'bee-kingdoms'), { recursive: true });
  for (const [unitId, kingdom] of Object.entries(kingdoms))
    await writeFile(join(dir, lang, 'bee-kingdoms', `${unitId}.json`), JSON.stringify(kingdom));
}

/** A rich unit "one" in both languages, with its phone case, and the Bee Kingdoms given for each language */
async function folderWithKingdoms(he: unknown, ar: unknown): Promise<string> {
  const rich = content.units.find(({ unit }) => unit.id === 'missing-package')?.unit;
  if (!rich) throw new Error('no missing-package unit');
  const unit = { ...structuredClone(rich), id: 'one' };
  const dir = await contentFolder([unit], [], {
    ar: { units: [{ ...structuredClone(unit), lang: 'ar', title: 'وحدة' }] },
  });
  for (const lang of ['he', 'ar'])
    await writeCases(dir, lang, {
      one: content.phoneCases.find((each) => each.unitId === 'missing-package' && each.lang === lang)
        ?.phoneCase,
    });
  if (he !== undefined) await writeKingdoms(dir, 'he', { one: he });
  if (ar !== undefined) await writeKingdoms(dir, 'ar', { one: ar });
  return dir;
}

test('startup requires a translated Time Machine with matching warning IDs', async () => {
  const folder = await folderWithKingdoms(hebrewKingdom, arabicKingdom);
  const file = join(folder, 'ar', 'time-machines', 'one.json');
  const stage = structuredClone(
    content.timeMachines.find((m) => m.lang === 'ar' && m.unitId === 'missing-package')?.timeMachine,
  );
  const warning = stage?.warnings[0];
  if (!warning) throw new Error('Missing warning fixture');
  warning.id = 'changed';
  await writeFile(file, JSON.stringify(stage));
  await expect(loadReadyContent(folder)).rejects.toThrow(/Time Machine.*faithful translation/);
  await unlink(file);
  await expect(loadReadyContent(folder)).rejects.toThrow(/no Time Machine in ar/);
});

test('every rich ready-made unit has its Bee Kingdom in each language, and each is playable', () => {
  const rich = content.units.filter(({ unit }) => unit.rich === true).map(({ unit }) => unit.id);
  expect(rich.sort()).toEqual(['missing-package', 'stranger']);
  for (const unitId of rich)
    for (const lang of ['he', 'ar']) {
      expect(problemsOfBeeKingdom(kingdomOf(unitId, lang)), `${unitId} in ${lang}`).toEqual([]);
    }
  expect(content.beeKingdoms).toHaveLength(4);
});

test('reads the Bee Kingdom of a unit in each language', async () => {
  const loaded = await loadReadyContent(await folderWithKingdoms(hebrewKingdom, arabicKingdom));
  expect(loaded.beeKingdoms.map(({ unitId, lang }) => `${unitId}/${lang}`)).toEqual(['one/he', 'one/ar']);
});

test.each([
  [
    'a Bee Kingdom that does not fit the template',
    () =>
      folderWithKingdoms({ ...hebrewKingdom, messages: hebrewKingdom.messages?.slice(0, 2) }, arabicKingdom),
    /bee-kingdoms[\\/]one\.json does not fit the Bee Kingdom template/,
  ],
  [
    'a Bee Kingdom the basic level cannot play (only grey cases)',
    () =>
      folderWithKingdoms(
        { ...hebrewKingdom, messages: hebrewKingdom.messages?.map((each) => ({ ...each, hardOnly: true })) },
        arabicKingdom,
      ),
    /too-few-matching/,
  ],
  [
    'a unit in Arabic whose Bee Kingdom is only in Hebrew',
    () => folderWithKingdoms(hebrewKingdom, undefined),
    /unit "one" \(ar\) has no stage 2 of its own/,
  ],
  [
    'an Arabic Bee Kingdom that changes more than the texts (a message that is not a red flag any more)',
    () => {
      const changed = structuredClone(arabicKingdom);
      const flag = changed.messages?.find((each) => each.flag);
      if (flag) flag.flag = false;
      return folderWithKingdoms(hebrewKingdom, changed);
    },
    /not a faithful translation[\s\S]*messages\.\d+\.flag/,
  ],
  [
    'an Arabic Bee Kingdom with another lens mark list',
    () => {
      const changed = structuredClone(arabicKingdom);
      const marked = changed.messages?.find((each) => each.marks);
      if (marked) marked.marks = [];
      return folderWithKingdoms(hebrewKingdom, changed);
    },
    /not a faithful translation[\s\S]*marks: length/,
  ],
])('stops on %s, and says where', async (_name, folder, message) => {
  await expect(loadReadyContent(await folder())).rejects.toThrow(message);
  await expect(loadReadyContent(await folder())).rejects.toThrow(ContentError);
});

test('a unit with its own s2 cannot have a Bee Kingdom beside it', async () => {
  const dir = await folderWithCases({}, {});
  await writeKingdoms(dir, 'he', { one: hebrewKingdom });
  await writeKingdoms(dir, 'ar', { one: arabicKingdom });
  await expect(loadReadyContent(dir)).rejects.toThrow(/"one" has its own s2/);
});

test('units in dev-units.json are in the content, and left out only when production asks', async () => {
  expect(content.units.some(({ unit }) => unit.id === 'missing-package')).toBe(true);
  const production = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
  const ids = (records: { unit: { id: string } }[]) => records.map(({ unit }) => unit.id);
  expect(ids(production.units)).not.toContain('missing-package');
  expect(ids(production.unitTranslations)).not.toContain('missing-package');
  expect(production.phoneCases.map(({ unitId }) => unitId)).not.toContain('missing-package');
  expect(production.beeKingdoms.map(({ unitId }) => unitId)).toEqual(['stranger', 'stranger']);
  expect(production.withheldUnitIds).toEqual(['missing-package']);
  expect(content.withheldUnitIds).toEqual([]);
  expect(ids(production.units)).toContain('stranger');
  expect(production.phoneCases.length).toBe(2);
  const dir = await folderWithCases({}, {});
  await writeFile(join(dir, 'dev-units.json'), JSON.stringify(['nope']));
  await expect(loadReadyContent(dir)).rejects.toThrow(/lists "nope", which is not a unit/);
});

test('every rich ready-made unit has its Swarm in each language, and each fits the template', () => {
  for (const unitId of ['missing-package', 'stranger'])
    for (const lang of ['he', 'ar']) {
      const swarm = swarmOf(unitId, lang);
      expect(problemsOfSwarm(swarm), `${unitId} in ${lang}`).toEqual([]);
      expect(swarm.friendGender).toBeDefined();
    }
  expect(content.swarms).toHaveLength(4);
});

test.each([
  [
    'a Swarm with too few actions (the game never fills it up with others)',
    (swarm: Swarm) => {
      swarm.helpful = swarm.helpful.slice(0, 3);
    },
    /does not fit the Swarm template[\s\S]*s4\.helpful: too-few/,
  ],
  [
    'a Swarm with an action too long for its bubble',
    (swarm: Swarm) => {
      const [first] = swarm.harmful;
      if (first) first.text = 'א'.repeat(41);
    },
    /s4\.harmful\.0\.text: too-long/,
  ],
  [
    'a Swarm with a gender that is not one of the two',
    (swarm: Swarm) => {
      Object.assign(swarm, { friendGender: 'other' });
    },
    /friendGender: not-allowed/,
  ],
])('stops on %s, and says where', async (_name, change, message) => {
  const folder = await folderWithKingdoms(hebrewKingdom, arabicKingdom);
  const swarm = swarmOf('missing-package', 'he');
  change(swarm);
  await writeFile(join(folder, 'he', 'swarms', 'one.json'), JSON.stringify(swarm));
  await expect(loadReadyContent(folder)).rejects.toThrow(message);
});

test('the Arabic Swarm must be a translation: the same gender and the same number of actions', async () => {
  const folder = await folderWithKingdoms(hebrewKingdom, arabicKingdom);
  const file = join(folder, 'ar', 'swarms', 'one.json');
  const changed = swarmOf('missing-package', 'ar');
  changed.friendGender = 'female';
  await writeFile(file, JSON.stringify(changed));
  await expect(loadReadyContent(folder)).rejects.toThrow(/Swarm.*faithful translation[\s\S]*friendGender/);
  await unlink(file);
  await expect(loadReadyContent(folder)).rejects.toThrow(/unit "one" \(ar\) has no Swarm in ar/);
});

test('a rich unit’s Swarm repeats the actions of its own s4, so the two cannot differ', async () => {
  const folder = await folderWithKingdoms(hebrewKingdom, arabicKingdom);
  /* The unit has its own s4 as well, as Noa's does: the same as its Swarm, in each language */
  for (const lang of ['he', 'ar']) {
    const file = join(folder, lang, 'units.json');
    const units = JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>[];
    const { friend, scenario, helpful, harmful } = swarmOf('missing-package', lang);
    for (const unit of units) unit.s4 = { friend, scenario, helpful, harmful };
    await writeFile(file, JSON.stringify(units));
  }
  await expect(loadReadyContent(folder)).resolves.toBeDefined();
  const file = join(folder, 'he', 'swarms', 'one.json');
  const swarm = swarmOf('missing-package', 'he');
  const [first] = swarm.helpful;
  if (first) first.text = 'שונה';
  await writeFile(file, JSON.stringify(swarm));
  await expect(loadReadyContent(folder)).rejects.toThrow(
    /Swarm of "one" in he does not repeat the friend, scenario and actions of its s4/,
  );
});
