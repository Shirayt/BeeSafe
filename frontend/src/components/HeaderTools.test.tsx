import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test } from 'vitest';
import { LANG_STORAGE_KEY } from '../i18n/languages.ts';
import { renderWithProviders } from '../test/render.tsx';
import { HeaderTools } from './HeaderTools.tsx';

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

test('the way to QueenB’s closet says “new!” only when items opened since it was last seen', () => {
  const { unmount } = renderWithProviders(<HeaderTools closetFresh />);
  expect(screen.getByRole('link', { name: 'הארון של QueenB · חדש!' })).toHaveAttribute('href', '/closet');
  unmount();
  renderWithProviders(<HeaderTools />);
  expect(screen.getByRole('link', { name: 'הארון של QueenB' })).toHaveAttribute('href', '/closet');
});

test('the language box offers the site’s languages, changes the whole site and keeps the choice', async () => {
  const user = userEvent.setup();
  renderWithProviders(<HeaderTools />);
  const box = screen.getByRole('combobox', { name: 'שפה' });
  expect(box).toHaveValue('he');
  expect([...(box as HTMLSelectElement).options].map((option) => option.textContent)).toEqual([
    'עברית',
    'العربية',
  ]);
  await user.selectOptions(box, 'ar');
  expect(document.documentElement).toHaveAttribute('lang', 'ar');
  expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');
  expect(screen.getByRole('combobox', { name: 'اللغة' })).toHaveValue('ar');
});

test('the look switch says the look it moves to, and puts it on the whole page', async () => {
  const user = userEvent.setup();
  renderWithProviders(<HeaderTools />);
  await user.click(screen.getByRole('button', { name: 'מעבר לתצוגה כהה' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  await user.click(screen.getByRole('button', { name: 'מעבר לתצוגה בהירה' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(screen.getByRole('button', { name: 'מעבר לתצוגה כהה' })).toBeInTheDocument();
});
