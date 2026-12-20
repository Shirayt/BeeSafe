// Every unit plays the same four pages and reads
// its stages from the unit itself (unit.s1 to unit.s4). Nothing is sent beside it, and nothing asks whether it is rich.
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import type { StageNumber } from '@beesafe/shared';
import arabicBully from '../../../../backend/content/ar/v5-units/bully.json';
import hebrewBully from '../../../../backend/content/he/v5-units/bully.json';
import hebrewFeed from '../../../../backend/content/he/v5-units/feed.json';
import hebrewShare from '../../../../backend/content/he/v5-units/share.json';
import generatedArabic from '../../../../backend/test/fixtures/generated/ar.json';
import generatedHebrew from '../../../../backend/test/fixtures/generated/he.json';
import hebrewStranger from '../../../../backend/content/he/v5-units/stranger.json';
import unitMinimal from '../../../../docs/examples/unit-minimal.json';
import { stagesOfUnitV5 } from '../../content/unit-v5.ts';
import { unit as unitOf } from '../../test/fixtures.ts';
import { mockStudentApi } from '../../test/student-api.ts';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { stagePageFor } from './stage-pages.ts';

/** The page of each stage, named by the title it sets: the same for every unit */
const STAGE_TITLES: Record<StageNumber, RegExp> = {
  1: /^שלב 1/,
  2: /^שלב 2 · ממלכת הדבורה/,
  3: /^שלב 3/,
  4: /^שלב 4/,
};

/** A unit the game has never seen: an ID and a topic nothing in the code knows, written only as the contract's JSON */
const UNFAMILIAR_ID = 'zq-unfamiliar-topic-7';
const unfamiliar = { ...unitMinimal, id: UNFAMILIAR_ID, n: 9 };

/* What the generation endpoint wrote (its mock provider), saved under an ID of the server's making */
const generated = [
  { ...generatedHebrew, id: 'f7a1c2d3-generated-he' },
  { ...generatedArabic, id: 'f7a1c2d3-generated-ar' },
];
const UNITS = [hebrewStranger, hebrewBully, hebrewShare, hebrewFeed, unfamiliar, ...generated];

test('stage numbers map to the four generic games', () => {
  expect(([1, 2, 3, 4] as const).map(stagePageFor)).toEqual([
    'phone-investigation',
    'bee-kingdom',
    'time-machine',
    'swarm',
  ]);
});

describe('a unit’s stages are the unit’s own', () => {
  test.each(UNITS)('$id: s1 to s4 are the four stages, read from the document', (document) => {
    const stages = stagesOfUnitV5(document);
    expect(stages.phoneCase).toBe(document.s1);
    expect(stages.beeKingdom).toBe(document.s2);
    expect(stages.timeMachine).toBe(document.s3);
    expect(stages.swarm).toBe(document.s4);
  });

  test('a unit of the live app is refused, with the reason', () => {
    expect(() => stagesOfUnitV5(unitOf({ id: 'bully' }))).toThrow(/all four version 5 stages/);
  });

  test.each(['s1', 's2', 's3', 's4'])('rejects an incomplete document at %s', (key) => {
    expect(() => stagesOfUnitV5({ ...unfamiliar, [key]: undefined })).toThrow(/all four version 5 stages/);
  });
});

describe.each(UNITS)('$id, played through the real app', (document) => {
  /* Stage 3 is covered by the page table above: its Pixi canvas cannot load in jsdom (react-reconciler/constants), as in every other test */
  test.each([1, 2, 4] as const)('stage %i opens the same page as every unit', async (stage) => {
    mockStudentApi({ player: { beeChosen: true, allStagesOpen: true } });
    /* Serve the full unit document. */
    server.use(
      http.get(`/api/units/${document.id}`, () =>
        HttpResponse.json({ unit: { unit: document, mine: false } }),
      ),
    );
    renderApp(`/units/${document.id}/stages/${String(stage)}`);
    await waitFor(() => {
      expect(document_title()).toMatch(STAGE_TITLES[stage]);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

const document_title = () => globalThis.document.title;

test('the Arabic document plays the same pages', async () => {
  mockStudentApi({ player: { beeChosen: true, allStagesOpen: true } });
  server.use(
    http.get('/api/units/bully', () => HttpResponse.json({ unit: { unit: arabicBully, mine: false } })),
  );
  renderApp('/units/bully/stages/4');
  await waitFor(() => {
    expect(globalThis.document.title).toMatch(/\S/);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
