import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { SPECIAL_ITEMS } from '../../../queenb/items.ts';
import { renderWithProviders } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';
import { UnlockDialog } from './UnlockDialog.tsx';

const items = (count: number) => SPECIAL_ITEMS.slice(0, count);

test('shows the first item on QueenB, names the next ones, and counts the rest', async () => {
  mockStudentApi();
  renderWithProviders(<UnlockDialog items={items(8)} onClose={vi.fn()} />);
  const dialog = await screen.findByRole('dialog', { name: 'פריט חדש נפתח' });
  expect(dialog).toHaveAttribute('open');
  expect(within(dialog).getByText('נפתחו 8 פריטים חדשים')).toBeInTheDocument();
  expect(within(dialog).getByRole('heading', { level: 3 })).toHaveTextContent(/^פתחת: /);
  /* 5 named, and "2 more" */
  expect(dialog.querySelectorAll('.more span')).toHaveLength(6);
  expect(within(dialog).getByText('ועוד 2')).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'ללבוש עכשיו' })).toHaveFocus();
  expect(within(dialog).getByRole('link', { name: 'לארון' })).toHaveAttribute('href', '/closet');
});

test('one item: no list of more', async () => {
  mockStudentApi();
  renderWithProviders(<UnlockDialog items={items(1)} onClose={vi.fn()} />);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('פריט חדש!')).toBeInTheDocument();
  expect(dialog.querySelector('.more')).toBeNull();
});

test('"wear now" dresses QueenB in the item and closes', async () => {
  const api = mockStudentApi();
  const onClose = vi.fn();
  const [first] = items(1);
  renderWithProviders(<UnlockDialog items={items(3)} onClose={onClose} />);
  await userEvent.click(await screen.findByRole('button', { name: 'ללבוש עכשיו' }));
  expect(onClose).toHaveBeenCalledOnce();
  await waitFor(() => {
    expect(api.changes).toEqual([
      `PATCH /api/me ${JSON.stringify({ beeLook: { [first?.slot ?? '']: first?.item.id } })}`,
    ]);
  });
});

test('"later" and a click outside the card close it without a change', async () => {
  const api = mockStudentApi();
  const onClose = vi.fn();
  const { rerender } = renderWithProviders(<UnlockDialog items={items(1)} onClose={onClose} />);
  await userEvent.click(await screen.findByRole('button', { name: 'אחר כך' }));
  expect(onClose).toHaveBeenCalledOnce();

  rerender(<UnlockDialog key="again" items={items(1)} onClose={onClose} />);
  const dialog = await screen.findByRole('dialog');
  /* Inside the card */
  await userEvent.click(within(dialog).getByRole('heading', { level: 3 }));
  expect(onClose).toHaveBeenCalledOnce();
  await userEvent.click(dialog);
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(api.changes).toEqual([]);
});
