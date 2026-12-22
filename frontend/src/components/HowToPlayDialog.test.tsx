import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ar from '../i18n/locales/ar.json';
import he from '../i18n/locales/he.json';
import { unit } from '../test/fixtures.ts';
import { renderWithProviders } from '../test/render.tsx';
import { StageHeader } from './StageHeader.tsx';

const STAGES = Array.from({ length: STAGE_COUNT }, (_, i) => (i + 1) as StageNumber);
const GAMES = ['phone', 'kingdom', 'timeMachine', 'swarm'] as const;

test.each([
  ['he', he],
  ['ar', ar],
] as const)('every stage explains its own game (%s)', async (lang, texts) => {
  const { help } = texts.stage;
  for (const stage of STAGES) {
    const { unmount } = renderWithProviders(
      <StageHeader unit={unit({ id: 'bully' })} stage={stage} xp={0} />,
      {
        lang,
      },
    );
    await userEvent.click(screen.getByRole('button', { name: help.title }));
    const dialog = screen.getByRole('dialog', { name: help.title });
    const game = GAMES[stage - 1] ?? 'phone';
    for (const text of Object.values(help[game])) expect(within(dialog).getByText(text)).toBeInTheDocument();
    unmount();
  }
});

test('the page hears when it opens and closes: by the button and by a click outside the card', async () => {
  const onHelp = vi.fn();
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={2} xp={0} onHelp={onHelp} />);
  const open = () => userEvent.click(screen.getByRole('button', { name: 'איך משחקים' }));
  await open();
  expect(onHelp.mock.calls).toEqual([[true]]);
  const close = screen.getByRole('button', { name: 'הבנתי' });
  expect(close).toHaveFocus();
  await userEvent.click(screen.getByRole('heading', { level: 2, name: 'איך משחקים' }));
  expect(onHelp).toHaveBeenCalledOnce();
  await userEvent.click(close);
  expect(onHelp.mock.calls).toEqual([[true], [false]]);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await open();
  await userEvent.click(screen.getByRole('dialog'));
  expect(onHelp).toHaveBeenLastCalledWith(false);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a key pressed in it does not reach the game, which hears the keys of the whole page', async () => {
  const heard = vi.fn();
  document.addEventListener('keydown', heard);
  renderWithProviders(<StageHeader unit={unit({ id: 'bully' })} stage={4} xp={0} />);
  await userEvent.click(screen.getByRole('button', { name: 'איך משחקים' }));
  fireEvent.keyDown(screen.getByRole('button', { name: 'הבנתי' }), { key: 'Escape' });
  expect(heard).not.toHaveBeenCalled();
  document.removeEventListener('keydown', heard);
});
