// Until the old site is gone (phase 8 of docs/fullstack-plan.md), the interface texts, the stage texts, the
// fonts, the images and the shared CSS are in both legacy/ and frontend/. These tests fail when a copy differs,
// so a change made in one place and not the other is found. Deleted with legacy/.
import { readdirSync, readFileSync } from 'node:fs';
import type { StageNumber, StoredUnit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { browserGlobals, loadBrowserScripts, plain } from '../../legacy/scripts/load-browser-scripts.mjs';
import { queenb } from '../src/content/he/queenb.ts';
import { stage1 } from '../src/content/he/stage-1.ts';
import { stage1Feed } from '../src/content/he/stage-1-feed.ts';
import { stage1Generic } from '../src/content/he/stage-1-generic.ts';
import { stage2 } from '../src/content/he/stage-2.ts';
import { stage4 } from '../src/content/he/stage-4.ts';
import { stage5 } from '../src/content/he/stage-5.ts';
import { stages } from '../src/content/he/stages.ts';
import he from '../src/i18n/locales/he.json' with { type: 'json' };
import { stagePageFor } from '../src/pages/stage/stage-pages.ts';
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
    'js/content/he/queenb-lines.js',
    'js/content/he/stage-1-generic.js',
    'js/content/he/stage-1-feed.js',
    'js/content/he/stage-1.js',
    'js/content/he/stage-2.js',
    'js/content/he/stage-4.js',
    'js/content/he/stage-5.js',
  ],
  browserGlobals(),
) as {
  Locales: { he: unknown };
  Content: {
    queenb: {
      mapLines: string[];
      unitFinished: string;
      onboarding: { say: string; kind?: string; expr?: string; next?: string }[];
      closet: Record<string, string[]>;
      stageOpenings: Record<string, string>;
      stageEndings: Record<string, string[]>;
      otherUnits: { stageOpenings: Record<string, string> };
    };
    stage1Generic: { brief: { tag: string }; otherUnits: Record<string, string> };
    stage1Feed: unknown;
    stage1: unknown;
    stage2: { warningSigns: { sign: string; pattern: RegExp }[] };
    stage4: unknown;
    stage5: unknown;
    stages: {
      name: string;
      game: string;
      goal: string;
      page: string;
      templatePages?: { unit?: string; page: string }[];
    }[];
  };
};

test('the interface texts are the old site’s, and the new app’s own are under app.*', () => {
  const { app: _app, ...shared } = he;
  expect(shared).toEqual(plain(legacy.Locales.he));
});

test('the stage texts are the old site’s', () => {
  expect(stages).toEqual(plain(legacy.Content.stages).map(({ name, game, goal }) => ({ name, game, goal })));
});

test('each stage is played on the page the old site chose', () => {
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
      expect(`${stagePageFor(n, unit as unknown as StoredUnit)}.html`).toBe(legacyPage);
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

test('QueenB’s lines on the map, in the closet and in the stages are the old site’s', () => {
  const { mapLines, unitFinished, onboarding, closet, stageOpenings, stageEndings, otherUnits } = plain(
    legacy.Content.queenb,
  );
  expect(queenb).toEqual({
    mapLines,
    unitFinished,
    onboarding: onboarding.map(({ expr, ...step }) => ({ ...step, ...(expr && { expression: expr }) })),
    closet,
    stageOpenings,
    stageEndings,
    otherUnits: { stageOpenings: otherUnits.stageOpenings },
  });
});

test('the texts of stage 1 for a unit in the template are the old site’s', () => {
  const { brief, otherUnits } = plain(legacy.Content.stage1Generic);
  expect(stage1Generic).toEqual({ brief: { tag: brief.tag }, otherUnits });
});

test('the story of stage 1 for the unit “feed” is the old site’s', () => {
  expect(stage1Feed).toEqual(plain(legacy.Content.stage1Feed));
});

test('the story of stage 1 for the unit “stranger” is the old site’s', () => {
  expect(stage1).toEqual(plain(legacy.Content.stage1));
});

test('the worlds, the messages, the warning signs and the brief of stage 2 are the old site’s', () => {
  /* JSON has no regular expressions: the patterns are compared by their source */
  const withSources = (signs: readonly { sign: string; pattern: RegExp }[]) =>
    signs.map(({ sign, pattern }) => ({ sign, pattern: pattern.source, flags: pattern.flags }));
  expect({ ...stage2, warningSigns: withSources(stage2.warningSigns) }).toEqual({
    ...plain(legacy.Content.stage2),
    warningSigns: withSources(legacy.Content.stage2.warningSigns),
  });
});

test('the actions, the brief and the end of stage 4 are the old site’s', () => {
  expect(stage4).toEqual(plain(legacy.Content.stage4));
});

test('the pairs, the skills and the brief of stage 5 are the old site’s', () => {
  expect(stage5).toEqual(plain(legacy.Content.stage5));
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
    ['src/pages/stage/stage-1-generic/stage-1-generic.css', 'css/pages/stage-1-generic.css'],
    ['src/pages/stage/stage-1-feed/stage-1-feed.css', 'css/pages/stage-1-feed.css'],
    ['src/pages/stage/stage-1/stage-1.css', 'css/pages/stage-1.css'],
    ['src/pages/stage/stage-2/stage-2.css', 'css/pages/stage-2.css'],
    ['src/pages/stage/stage-4/stage-4.css', 'css/pages/stage-4.css'],
    ['src/pages/stage/stage-5/stage-5.css', 'css/pages/stage-5.css'],
  ] as const) {
    expect(readFileSync(new URL(copy, CLIENT), 'utf8'), copy).toBe(
      readFileSync(new URL(original, LEGACY), 'utf8'),
    );
  }
});
