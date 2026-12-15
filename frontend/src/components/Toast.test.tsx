import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderWithProviders } from '../test/render.tsx';
import { useToast } from './toast-context.ts';
import { TOAST_DURATION_MS } from './ToastProvider.tsx';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function Shows({ text, good }: { text: string; good?: boolean }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        toast.show(text, good === undefined ? {} : { good });
      }}
    >
      show
    </button>
  );
}

test('a message is announced (role status), then hides after its time', () => {
  renderWithProviders(<Shows text="נשמר" good />);
  act(() => {
    screen.getByRole('button').click();
  });
  const toast = screen.getByRole('status');
  expect(toast).toHaveTextContent('נשמר');
  expect(toast).toHaveClass('toast', 'on', 'good');
  act(() => {
    vi.advanceTimersByTime(TOAST_DURATION_MS);
  });
  expect(toast).not.toHaveClass('on');
});

test('a new message replaces the one shown and starts its time again', () => {
  renderWithProviders(<Shows text="שוב" />);
  act(() => {
    screen.getByRole('button').click();
  });
  act(() => {
    vi.advanceTimersByTime(TOAST_DURATION_MS - 100);
    screen.getByRole('button').click();
    vi.advanceTimersByTime(200);
  });
  expect(screen.getByRole('status')).toHaveClass('on');
  expect(screen.getByRole('status')).not.toHaveClass('good');
});
