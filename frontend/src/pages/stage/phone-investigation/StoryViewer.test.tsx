import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { CaseHighlight } from '../../../content/types.ts';
import { phoneViewOf } from '../../../test/phone-cases.ts';
import { renderWithProviders } from '../../../test/render.tsx';
import { StoryViewer } from './StoryViewer.tsx';

const story = phoneViewOf('stranger', 'he');

/* A highlight of a future case, with more than one story */
const HIGHLIGHT: CaseHighlight = {
  label: 'קיץ',
  cover: 'bundled/gallery/sunset-beach.webp',
  stories: [
    { visual: 'bundled/gallery/sunset-beach.webp', date: '01.08', caption: 'ראשון' },
    { visual: 'bundled/gallery/pizza.webp', date: '02.08', caption: 'שני' },
    { visual: 'bundled/gallery/moon.webp', date: '03.08', caption: 'שלישי' },
  ],
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function show(onClose = vi.fn()) {
  renderWithProviders(
    <StoryViewer highlight={HIGHLIGHT} account="noa_13" avatar={null} pictures={story} onClose={onClose} />,
  );
  return onClose;
}

test('the stories of a highlight play in order and stop at its last one', () => {
  const onClose = show();
  expect(screen.getByText('ראשון')).toBeInTheDocument();
  expect(document.querySelectorAll('.story-bar')).toHaveLength(3);
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(screen.getByText('שני')).toBeInTheDocument();
  expect(screen.getByText('02.08')).toBeInTheDocument();
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(screen.getByText('שלישי')).toBeInTheDocument();
  /* The last one stays, open, with no next story */
  act(() => {
    vi.advanceTimersByTime(20_000);
  });
  expect(screen.getByText('שלישי')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'לסטורי הבא' })).toBeNull();
  expect(onClose).not.toHaveBeenCalled();
});

test('a tap on either side goes to the story before or after it; closing stops the timer', () => {
  const onClose = show();
  expect(screen.queryByRole('button', { name: 'לסטורי הקודם' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'לסטורי הבא' }));
  expect(screen.getByText('שני')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'לסטורי הקודם' }));
  expect(screen.getByText('ראשון')).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('dialog', { name: 'סטוריז: קיץ' }), { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
});

test('closed, it leaves no timer behind', () => {
  const { rerender } = renderWithProviders(
    <StoryViewer highlight={HIGHLIGHT} account="noa_13" avatar={null} pictures={story} onClose={vi.fn()} />,
  );
  const timers = vi.getTimerCount();
  rerender(<span />);
  expect(vi.getTimerCount()).toBe(timers - 1);
});
