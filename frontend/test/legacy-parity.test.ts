// Until the old site is gone (phase 8 of docs/fullstack-plan.md), the interface texts, the stage texts, the
// fonts, the images and the shared CSS are in both legacy/ and frontend/. These tests fail when a copy differs,
// so a change made in one place and not the other is found. Deleted with legacy/.
import { readdirSync, readFileSync } from 'node:fs';
import type { StageNumber, StoredUnit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { browserGlobals, loadBrowserScripts, plain } from '../../legacy/scripts/load-browser-scripts.mjs';
import { queenb } from '../src/content/he/queenb.ts';
import { phoneInvestigation } from '../src/content/he/phone-investigation.ts';
import { phoneFeed } from '../src/content/he/phone-feed.ts';
import { phoneGeneric } from '../src/content/he/phone-generic.ts';
import { beeKingdom } from '../src/content/he/bee-kingdom.ts';
import { swarm } from '../src/content/he/swarm.ts';
import { timeMachine } from '../src/content/he/time-machine.ts';
import { createUnit } from '../src/content/he/create-unit.ts';
import { dashboard } from '../src/content/he/dashboard.ts';
import { educatorFeed } from '../src/content/he/educator-feed.ts';
import { memory } from '../src/content/he/memory.ts';
import { stages } from '../src/content/he/stages.ts';
import he from '../src/i18n/locales/he.json' with { type: 'json' };
import { stagePageFor, type StagePageId } from '../src/pages/stage/stage-pages.ts';
import { DEMO_CLASSES } from '../src/pages/teacher/demo-classes.ts';
import { normalizeCss } from './css.ts';

const LEGACY = new URL('../../legacy/', import.meta.url);
const CLIENT = new URL('../', import.meta.url);

const legacy = loadBrowserScripts(
  [
    'assets/vendor/i18next.min.js',
    'locales/he.js',
    'js/shared/i18n.js',
    'js/shared/content.js',
    'js/content/he/units.js',
    'js/content/he/educator-feed.js',
    'js/content/he/dashboard.js',
    'js/content/he/queenb-lines.js',
    'js/content/he/stage-1-generic.js',
    'js/content/he/stage-1-feed.js',
    'js/content/he/stage-1.js',
    'js/content/he/stage-2.js',
    'js/content/he/stage-3.js',
    'js/content/he/stage-4.js',
    'js/content/he/stage-5.js',
  ],
  browserGlobals(),
) as {
  Locales: { he: unknown };
  Content: {
    queenb: unknown;
    stage1Generic: { brief: { tag: string }; otherUnits: Record<string, string> };
    stage1Feed: unknown;
    stage1: unknown;
    stage2: { warningSigns: { sign: string; pattern: RegExp }[] };
    stage3: unknown;
    stage4: unknown;
    stage5: unknown;
    unitTopics: { label: string; unitId?: string; words?: RegExp }[];
    demoTeacher: { name: string; role: string; grade: string };
    dashboard: unknown;
    educatorFeed: { myClass: { name: string; students: number; sign: string; correctPercent: number } };
    stages: {
      name: string;
      game: string;
      goal: string;
      page: string;
      templatePages?: { unit?: string; page: string }[];
    }[];
  };
};

/* The sections named after a game here, which the old site named after its stage */
const GAME_SECTIONS: Record<string, string> = {
  stage1: 'phoneInvestigation',
  stage1Feed: 'phoneFeed',
  stage1Generic: 'phoneGeneric',
  stage2: 'beeKingdom',
  stage3: 'timeMachine',
  stage4: 'swarm',
  stage5: 'memory',
};

test('the interface texts are the old site’s, and the new app’s own are under app.*', () => {
  const { app: _app, ...shared } = he;
  const old = Object.entries(plain(legacy.Locales.he) as Record<string, unknown>);
  expect(shared).toEqual(
    Object.fromEntries(old.map(([section, texts]) => [GAME_SECTIONS[section] ?? section, texts])),
  );
});

test('the stage texts are the old site’s', () => {
  expect(stages).toEqual(plain(legacy.Content.stages).map(({ name, game, goal }) => ({ name, game, goal })));
});

test('each stage is played on the page the old site chose', () => {
  /* The old site's page for each page here, which is named after its game */
  const LEGACY_PAGE: Record<StagePageId, string> = {
    'phone-investigation': 'stage-1.html',
    'phone-feed': 'stage-1-feed.html',
    'phone-generic': 'stage-1-generic.html',
    'bee-kingdom': 'stage-2.html',
    'time-machine': 'stage-3.html',
    swarm: 'stage-4.html',
    memory: 'stage-5.html',
  };
  /* Only what the page choice reads: the ID, and whether the unit is rich */
  const units = [{ id: 'stranger', rich: true }, { id: 'feed' }, { id: 'u123' }] as const;
  legacy.Content.stages.forEach((stage, i) => {
    for (const unit of units) {
      const legacyPage =
        ('rich' in unit
          ? undefined
          : stage.templatePages?.find((option) => !option.unit || option.unit === unit.id)?.page) ??
        stage.page;
      const n = (i + 1) as StageNumber;
      expect(LEGACY_PAGE[stagePageFor(n, unit as unknown as StoredUnit)]).toBe(legacyPage);
    }
  });
});

test('the fonts and images are the same files', () => {
  for (const [from, to] of [
    ['assets/fonts/', 'src/assets/fonts/'],
    ['assets/images/', 'src/assets/images/'],
  ] as const) {
    for (const name of readdirSync(new URL(from, LEGACY))) {
      const copy =
        name === 'favicon.svg' ? new URL('public/favicon.svg', CLIENT) : new URL(to + name, CLIENT);
      expect(readFileSync(copy).equals(readFileSync(new URL(from + name, LEGACY))), name).toBe(true);
    }
  }
});

test('the shared CSS is the same, but for where the fonts are', () => {
  for (const name of ['base', 'theme', 'effects', 'student', 'teacher', 'stage-header']) {
    const copy = readFileSync(new URL(`src/styles/${name}.css`, CLIENT), 'utf8');
    const original = readFileSync(new URL(`css/shared/${name}.css`, LEGACY), 'utf8');
    expect(copy, name).toBe(original.replaceAll('../../assets/fonts/', '../assets/fonts/'));
  }
});

/* JSON has no regular expressions: they are compared by their source and flags. The old ones were made in another
   realm, so they are told by their type and not by instanceof */
const withPatterns = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (_key, item: unknown) =>
      Object.prototype.toString.call(item) === '[object RegExp]'
        ? { pattern: (item as RegExp).source, flags: (item as RegExp).flags }
        : item,
    ),
  );

test('everything QueenB says, on the map, in the closet, in the stages and in the chat, is the old site’s', () => {
  const old = legacy.Content.queenb as { onboarding: { expr?: string }[] };
  const expected = {
    ...(withPatterns(old) as object),
    onboarding: old.onboarding.map(({ expr, ...step }) => ({ ...step, ...(expr && { expression: expr }) })),
  };
  expect(withPatterns(queenb)).toEqual(expected);
});

test('the chat’s styles are the old site’s, formatted', () => {
  const original =
    /const css = `([\s\S]*?)`;/.exec(readFileSync(new URL('js/shared/buddy.js', LEGACY), 'utf8'))?.[1] ?? '';
  expect(original).not.toBe('');
  expect(normalizeCss(readFileSync(new URL('src/queenb/buddy/buddy.css', CLIENT), 'utf8'))).toBe(
    normalizeCss(original),
  );
});

test('the texts of stage 1 for a unit in the template are the old site’s', () => {
  const { brief, otherUnits } = plain(legacy.Content.stage1Generic);
  expect(phoneGeneric).toEqual({ brief: { tag: brief.tag }, otherUnits });
});

test('the story of stage 1 for the unit “feed” is the old site’s', () => {
  expect(phoneFeed).toEqual(plain(legacy.Content.stage1Feed));
});

test('the story of stage 1 for the unit “stranger” is the old site’s', () => {
  expect(phoneInvestigation).toEqual(plain(legacy.Content.stage1));
});

test('the worlds, the messages, the warning signs and the brief of stage 2 are the old site’s', () => {
  /* JSON has no regular expressions: the patterns are compared by their source */
  const withSources = (signs: readonly { sign: string; pattern: RegExp }[]) =>
    signs.map(({ sign, pattern }) => ({ sign, pattern: pattern.source, flags: pattern.flags }));
  expect({ ...beeKingdom, warningSigns: withSources(beeKingdom.warningSigns) }).toEqual({
    ...plain(legacy.Content.stage2),
    warningSigns: withSources(legacy.Content.stage2.warningSigns),
  });
});

test('the messages, the story and the tour of stage 3 are the old site’s', () => {
  expect(timeMachine).toEqual(plain(legacy.Content.stage3));
});

test('the actions, the brief and the end of stage 4 are the old site’s', () => {
  expect(swarm).toEqual(plain(legacy.Content.stage4));
});

test('the pairs, the skills and the brief of stage 5 are the old site’s', () => {
  expect(memory).toEqual(plain(legacy.Content.stage5));
});

test('the topics of the unit creation page, and the author of a shared unit, are the old site’s', () => {
  expect(createUnit.demoTeacher).toEqual(plain(legacy.Content.demoTeacher));
  /* A pattern is compared by what it matches: its source and flags */
  const topic = (item: { label: string; unitId?: string; words?: RegExp }) => ({
    ...item,
    words: item.words && [item.words.source, item.words.flags],
  });
  expect(createUnit.topics.map(topic)).toEqual(legacy.Content.unitTopics.map(topic));
});

test('the teacher’s class in the educator feed is the old site’s', () => {
  const { name, students, ...rest } = plain(legacy.Content.educatorFeed.myClass);
  expect(educatorFeed.myClass).toEqual(rest);
  /* Its name and size are the first demo class's, which the interface texts and DEMO_CLASSES have */
  expect(name).toBe(he.teacher.demoClasses.c2);
  expect(students).toBe(DEMO_CLASSES[0].students);
});

test('the dashboard’s sample class, signs and lesson are the old site’s', () => {
  expect(dashboard).toEqual(plain(legacy.Content.dashboard));
});

test('QueenB’s styles in the stages are the old site’s, formatted', () => {
  const original =
    /const qbCss = `([\s\S]*?)`;/.exec(
      readFileSync(new URL('js/shared/stage-progress.js', LEGACY), 'utf8'),
    )?.[1] ?? '';
  expect(original).not.toBe('');
  expect(normalizeCss(readFileSync(new URL('src/pages/stage/kit/stage-queenb.css', CLIENT), 'utf8'))).toBe(
    normalizeCss(original),
  );
});

test('each ported page’s CSS is a copy of the old page’s', () => {
  for (const [copy, original] of [
    ['src/pages/map/map.css', 'css/pages/map.css'],
    ['src/pages/closet/closet.css', 'css/pages/closet.css'],
    ['src/pages/stage/phone-generic/phone-generic.css', 'css/pages/stage-1-generic.css'],
    ['src/pages/stage/phone-feed/phone-feed.css', 'css/pages/stage-1-feed.css'],
    ['src/pages/stage/phone-investigation/phone-investigation.css', 'css/pages/stage-1.css'],
    ['src/pages/stage/bee-kingdom/bee-kingdom.css', 'css/pages/stage-2.css'],
    ['src/pages/stage/swarm/swarm.css', 'css/pages/stage-4.css'],
    ['src/pages/stage/memory/memory.css', 'css/pages/stage-5.css'],
    ['src/pages/teacher/create-unit/create-unit.css', 'css/pages/create-unit.css'],
    ['src/pages/teacher/educator-feed/educator-feed.css', 'css/pages/educator-feed.css'],
    ['src/pages/teacher/dashboard/dashboard.css', 'css/pages/dashboard.css'],
  ] as const) {
    expect(readFileSync(new URL(copy, CLIENT), 'utf8'), copy).toBe(
      readFileSync(new URL(original, LEGACY), 'utf8'),
    );
  }
});
