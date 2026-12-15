import { expect, test } from 'vitest';
import { stage1Feed as story } from '../../../content/he/stage-1-feed.ts';
import type { FeedActionId } from '../../../content/types.ts';
import { clueEntrance, endXp, meterColour, meterLevel, meterOf, previewOf, starsFor } from './feed-case.ts';

const chosen = (...ids: FeedActionId[]) => new Set(ids);

test('the stars: 3 from 9 clues, 2 from 7, else 1', () => {
  expect([6, 7, 8, 9, 10].map(starsFor)).toEqual([1, 2, 2, 3, 3]);
});

test('the meter starts at 25, moves by each chosen action, and stays between 0 and 100', () => {
  expect(meterOf(chosen(), story.actions)).toBe(25);
  expect(meterOf(chosen('mute', 'hobby'), story.actions)).toBe(60);
  expect(meterOf(chosen('more', 'del'), story.actions)).toBe(0);
  expect(meterOf(chosen('mute', 'hobby', 'likes', 'break', 'night', 'talk'), story.actions)).toBe(100);
});

test('what the meter says, and its colour', () => {
  expect([0, 44, 45, 64, 65, 79, 80, 100].map(meterLevel)).toEqual([
    'tiring',
    'tiring',
    'better',
    'better',
    'almost',
    'almost',
    'good',
    'good',
  ]);
  expect([44, 45, 79, 80].map(meterColour)).toEqual(['low', 'mid', 'mid', 'high']);
});

test('the preview: the perfect accounts until they are muted, the chosen help above them, a friend’s post last', () => {
  const names = (ids: FeedActionId[]) =>
    previewOf(chosen(...ids), story.preview).map((entry) =>
      entry.kind === 'post' ? entry.post.name : entry.night ? 'night' : 'banner',
    );
  expect(names([])).toEqual(['life.perfect', 'travel.dream', 'עדי']);
  expect(names(['talk', 'break', 'night', 'hobby', 'mute', 'more'])).toEqual([
    'עדי',
    'banner',
    'night',
    'ציור_יומי',
    'מטבח_קטן',
    'perfect.daily',
    'עדי',
  ]);
});

test('the XP at the end: 30, and 5 for each helpful action', () => {
  expect(endXp(chosen(), story.actions)).toBe(30);
  expect(endXp(chosen('mute', 'more', 'talk'), story.actions)).toBe(40);
});

test('where each clue is entered from: Pixo’s tab, the thread, the note, the burst, or the app’s first screen', () => {
  expect(clueEntrance('deleted', story)).toEqual({ kind: 'tab', tab: 'me' });
  expect(clueEntrance('likes', story)).toEqual({ kind: 'tab', tab: 'act' });
  expect(clueEntrance('edited', story)).toBeNull();
  expect(clueEntrance('validation', story)).toEqual({ kind: 'thread', id: 'adi' });
  expect(clueEntrance('compare', story)).toEqual({ kind: 'note', id: 'diary' });
  expect(clueEntrance('takes', story)).toEqual({ kind: 'burst' });
  expect(clueEntrance('night', story)).toBeNull();
  expect(clueEntrance('nope', story)).toBeNull();
});
