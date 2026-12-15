// The certificate of stage 5 (certificate.ts) against drawCert() in legacy/js/pages/stage-5.js. That lives inside
// the old page's script, so its source is cut out of it and run on its own, with what it reads from the page
// given to it. Both draw on a context that records every call and every property set, and the records are
// compared. Deleted with legacy/ (phase 8).
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { drawCertificate, type CertificateTexts } from '../src/pages/stage/memory/certificate.ts';

const source = readFileSync(new URL('../../legacy/js/pages/stage-5.js', import.meta.url), 'utf8');

/** The code from `start` to the brace that closes the first one after it */
function cut(start: string): string {
  const from = source.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = source.indexOf('{', from); i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(from, i + 1);
  }
  throw new Error(`No end for ${start}`);
}

/** A 2D context that writes down what is done to it. Text is measured as 30px a letter */
function recordingContext() {
  const calls: string[] = [];
  const context = new Proxy(
    {},
    {
      get: (_, key) => {
        if (typeof key !== 'string') return undefined;
        return (...args: unknown[]) => {
          calls.push(`${key}(${JSON.stringify(args)})`);
          return key === 'measureText' ? { width: String(args[0]).length * 30 } : undefined;
        };
      },
      set: (_, key, value) => {
        calls.push(`${String(key)} = ${JSON.stringify(value)}`);
        return true;
      },
    },
  );
  return { calls, context: context as CanvasRenderingContext2D };
}

/* The page's translations, as their keys and options, so both versions are seen to ask for the same texts */
const t = (key: string, options?: object) => `${key}${options ? JSON.stringify(options) : ''}`;
/* The old page's keys are under stage5; here they are named after the game */
const oldT = (key: string, options?: object) => t(key.replace(/^stage5\./, 'memory.'), options);
const NAME = 'נועה';
const UNIT_TITLE = 'הזר ברשת';
const SKILLS = ['א', 'ב', 'ג', 'ד'];
const XP = 187;
const DATE = '14.12.2026';

async function drawLegacy(dir: 'rtl' | 'ltr') {
  const { calls, context } = recordingContext();
  const page = {
    $: () => ({ getContext: () => context }),
    document: { fonts: { ready: Promise.resolve(), load: () => Promise.resolve() } },
    I18n: { dir, t: oldT, formatDate: () => DATE },
    SQU: { STAGE_COUNT: 5 },
    S: { xp: XP },
    APP: 'BeeSafe',
    UNIT_TITLE,
    SKILLS,
    Math,
    Date,
  };
  const drawCert = runInNewContext(
    `${cut('function rr(')}${cut('function boxp(')}${cut('async function drawCert(')}drawCert`,
    page,
  ) as (name: string) => Promise<void>;
  await drawCert(NAME);
  return calls;
}

function drawPorted(dir: 'rtl' | 'ltr') {
  const { calls, context } = recordingContext();
  const texts: CertificateTexts = {
    title: t('memory.cert.title'),
    certify: t('memory.cert.certify'),
    completed: t('memory.cert.completed', { count: 5, unit: UNIT_TITLE }),
    stages: t('memory.cert.stages'),
    date: t('memory.cert.date', { date: DATE }),
    xp: t('memory.cert.xp', { xp: XP }),
    demo: t('memory.cert.demo'),
  };
  drawCertificate(context, { name: NAME, skills: SKILLS, stageCount: 5, texts, dir });
  return calls;
}

test.each(['rtl', 'ltr'] as const)('the certificate is drawn as the old page drew it (%s)', async (dir) => {
  const legacy = await drawLegacy(dir);
  expect(legacy.length).toBeGreaterThan(1000);
  expect(drawPorted(dir)).toEqual(legacy);
});
