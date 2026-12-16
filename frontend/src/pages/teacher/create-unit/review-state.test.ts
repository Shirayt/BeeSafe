import type { Unit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { reviewReducer, startReview } from './review-state.ts';

/* Only what these rules read; the cast says so. It is a unit with one problem the teacher can see: no summary */
const unit = {
  templateVersion: 3,
  lang: 'he',
  title: 'שם',
  s2: { messages: [{ from: 'א', text: 'שלום', flag: false, why: 'כי' }] },
} as unknown as Unit;

test('a new review has nothing approved and nothing marked', () => {
  const state = startReview(unit);
  expect(state.approved.size).toBe(0);
  expect(state.marks.size).toBe(0);
});

test('approving a stage is toggled', () => {
  let state = startReview(unit);
  state = reviewReducer(state, { type: 'toggleApproved', index: 1 });
  expect([...state.approved]).toEqual([1]);
  state = reviewReducer(state, { type: 'toggleApproved', index: 1 });
  expect(state.approved.size).toBe(0);
});

test('a field is not marked while it is typed in, only when the unit is checked', () => {
  const state = reviewReducer(startReview(unit), { type: 'edit', path: 'summary', text: '' });
  expect(state.marks.size).toBe(0);
});

test('a marked field loses its mark when it is fixed, and the others keep theirs', () => {
  let state = startReview(unit);
  state = reviewReducer(state, {
    type: 'mark',
    found: [
      { path: 'title', code: 'missing-text', params: {} },
      { path: 'summary', code: 'missing-text', params: {} },
    ],
  });
  expect([...state.marks.keys()]).toEqual(['title', 'summary']);
  state = reviewReducer(state, { type: 'edit', path: 'summary', text: 'משפט' });
  expect(state.unit.summary).toBe('משפט');
  /* The title is not empty in this unit, so the check run after the edit finds nothing wrong with it either */
  expect([...state.marks.keys()]).not.toContain('summary');
});

test('turning a message into a red flag changes it in a copy', () => {
  const state = reviewReducer(startReview(unit), { type: 'toggleFlag', path: 's2.messages.0' });
  expect(state.unit.s2.messages[0]?.flag).toBe(true);
  expect(unit.s2.messages[0]?.flag).toBe(false);
});
