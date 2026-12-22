import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoText } from '../i18n/pseudo.ts';
import { unit } from '../test/fixtures.ts';
import { renderWithProviders } from '../test/render.tsx';
import { StageHeader } from './StageHeader.tsx';

test('shows the unit, the stage of four and its goal, the XP in the format of the language, and a link to the map', () => {
  renderWithProviders(
    <StageHeader unit={unit({ id: 'bully', title: 'בריונות ברשת' })} stage={2} xp={1250} />,
    { path: '/units/bully/stages/2' },
  );
  expect(screen.getByRole('heading', { level: 1, name: 'יחידה: בריונות ברשת' })).toBeInTheDocument();
  expect(screen.getByText('שלב 2 מתוך 4')).toBeInTheDocument();
  expect(screen.getByText('דרכי זיהוי')).toBeInTheDocument();
  expect(screen.getByText('1,250 XP')).toHaveAttribute('data-xp', '1250');
  expect(screen.getByRole('link', { name: 'חזרה למפה' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'חזרה למפה' })).not.toHaveAttribute('aria-current');
});

test('the progress dots: the stages before are done, this one is on, with a label for screen readers', () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={3} xp={0} />);
  const path = screen.getByRole('img', { name: 'התקדמות ביחידה: שלב 3 מתוך 4' });
  const dots = path.querySelectorAll('i');
  expect([...dots].map((dot) => dot.className)).toEqual(['done', 'done', 'on', '']);
  expect(dots[2]).toHaveAttribute('data-current');
});

test('a finished stage marks its own dot done', () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={4} xp={0} done />);
  const dots = screen.getByRole('img', { name: 'התקדמות ביחידה: שלב 4 מתוך 4' }).querySelectorAll('i');
  expect([...dots].map((dot) => dot.className)).toEqual(['done', 'done', 'done', 'done']);
});

test('the markup is the one its CSS styles', () => {
  const { container } = renderWithProviders(
    <StageHeader unit={unit({ id: 'bully' })} stage={4} xp={0} withStageName>
      <button type="button" id="extra" />
    </StageHeader>,
  );
  const header = container.querySelector('header.top');
  expect(header).not.toBeNull();
  expect(
    [...(header?.children ?? [])].map(
      (child) => child.tagName.toLowerCase() + (child.id ? `#${child.id}` : ''),
    ),
  ).toEqual(['a', 'div', 'div', 'div', 'div#xp', 'button#extra', 'div']);
  /* How to play and the mute button are the last of the tools every student page has */
  expect(header?.querySelector('.header-tools > :nth-last-child(2)')).toHaveAttribute('id', 'help');
  expect(header?.querySelector('.header-tools > :last-child')).toHaveAttribute('id', 'snd');
  expect(within(header as HTMLElement).getByText('נחיל העזרה')).toBeInTheDocument();
});

test('the mute button says whether the sounds are muted', async () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={1} xp={0} />);
  const mute = screen.getByRole('button', { name: 'השתקת צלילים' });
  expect(mute).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(mute);
  expect(mute).toHaveAttribute('aria-pressed', 'true');
});

test('a unit in another language than the page is marked with its language and direction', () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'x', title: 'Hello', lang: 'en' })} stage={1} xp={0} />);
  const title = screen.getByText('Hello');
  expect(title).toHaveAttribute('lang', 'en');
  expect(title).toHaveAttribute('dir', 'ltr');
  expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('lang');
});

test('in the test language the stage texts are pseudo and nothing is marked as another language', () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={1} xp={0} />, { lang: PSEUDO_LANG });
  expect(screen.getByText(pseudoText('הבנת הבעיה'))).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 }).querySelector('[lang]')).toBeNull();
});

test('the XP grows for a moment when it changes, and not when the page opens', async () => {
  const props = { unit: unit({ id: 'bully' }), stage: 1 } as const;
  const { rerender } = renderWithProviders(<StageHeader {...props} xp={0} />);
  const badge = screen.getByText('0 XP');
  expect(badge).not.toHaveClass('bump');
  rerender(<StageHeader {...props} xp={20} />);
  expect(badge).toHaveClass('bump');
  await waitFor(() => {
    expect(badge).not.toHaveClass('bump');
  });
});

test('a stage’s header has the tools of every student page: the closet, the language and the look', () => {
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={2} xp={0} />);
  const header = screen.getByRole('banner');
  expect(within(header).getByRole('link', { name: 'הארון של QueenB' })).toHaveAttribute('href', '/closet');
  expect(within(header).getByRole('combobox', { name: 'שפה' })).toBeInTheDocument();
  expect(within(header).getByRole('button', { name: 'מעבר לתצוגה כהה' })).toBeInTheDocument();
});
