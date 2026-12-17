import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { renderApp } from '../../test/render.tsx';
import { mockStudentApi, score } from '../../test/student-api.ts';

/* The unit `stranger` is rich, `bully` is in the template; a unit is finished when every stage has a score */

afterEach(() => {
  vi.restoreAllMocks();
});

const finished = (unitId: string) => [1, 2, 3, 4].map((stage) => score(unitId, stage as 1 | 2 | 3 | 4, 60));

/** A canvas context that draws nothing: jsdom has none */
function fakeCanvas({ png = true } = {}) {
  const context = new Proxy(
    {},
    {
      get: (_, key) => (key === 'measureText' ? () => ({ width: 100 }) : () => undefined),
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => {
    done(png ? new Blob(['png'], { type: 'image/png' }) : null);
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AA==');
}

test('a finished unit opens its certificate page: QueenB, the title, and the name form', async () => {
  mockStudentApi({ player: { beeChosen: true }, scores: finished('stranger') });
  renderApp('/units/stranger/certificate');
  expect(await screen.findByRole('heading', { name: 'סיימת את "הזר ברשת"' })).toBeInTheDocument();
  expect(document.title).toBe('BeeSafe · התעודה שלי');
  expect(screen.getByText('כתבי את השם שלך, והתעודה מוכנה.')).toBeInTheDocument();
  expect(await screen.findByText(/./, { selector: '#cert .qbe .qbb-say' })).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByRole('textbox', { name: 'השם שלך' })).toHaveFocus();
  });
  /* The buttons come with the certificate */
  expect(screen.queryByRole('button', { name: 'הורדת התעודה' })).not.toBeInTheDocument();
});

test('an unfinished unit redirects a signed-in player to the map', async () => {
  mockStudentApi({
    player: { beeChosen: true },
    scores: finished('stranger').slice(0, 3),
  });
  renderApp('/units/stranger/certificate');
  expect(await screen.findByRole('button', { name: /שלב 4/ })).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'השם שלך' })).not.toBeInTheDocument();
});

test('with every stage open, the certificate opens even when the unit is not finished', async () => {
  mockStudentApi({ player: { beeChosen: true, allStagesOpen: true } });
  renderApp('/units/stranger/certificate');
  expect(await screen.findByRole('textbox', { name: 'השם שלך' })).toBeInTheDocument();
});

test('the certificate needs a name; with one it is drawn, and downloaded as a PNG named after her', async () => {
  mockStudentApi({ player: { beeChosen: true }, scores: finished('stranger') });
  fakeCanvas();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:certificate');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download);
  });
  const user = userEvent.setup();
  renderApp('/units/stranger/certificate');
  const name = await screen.findByRole('textbox', { name: 'השם שלך' });
  await user.click(screen.getByRole('button', { name: 'ליצור תעודה' }));
  expect(screen.getByText('צריך שם כדי ליצור תעודה')).toBeInTheDocument();
  expect(name).toHaveAttribute('aria-invalid', 'true');
  expect(name).toHaveAccessibleDescription('צריך שם כדי ליצור תעודה');
  expect(name).toHaveFocus();

  await user.type(name, ' נועה ');
  await user.click(screen.getByRole('button', { name: 'ליצור תעודה' }));
  expect(await screen.findByRole('button', { name: 'עדכון השם' })).toBeInTheDocument();
  expect(name).not.toHaveAttribute('aria-invalid');
  expect(document.querySelector('#cwrap')).toHaveClass('on');
  expect(screen.getByRole('img', { name: 'תעודה' })).toBeInTheDocument();
  const certificateButtons = document.querySelector<HTMLElement>('#certBtns');
  expect(certificateButtons).toBeVisible();
  if (certificateButtons)
    expect(within(certificateButtons).getByRole('link', { name: 'חזרה למפה' })).toHaveAttribute('href', '/');

  await user.click(screen.getByRole('button', { name: 'הורדת התעודה' }));
  await waitFor(() => {
    expect(downloads).toEqual(['תעודה-נועה.png']);
  });
  expect(document.querySelector('#saved')).not.toHaveClass('on');
});

test('when the browser cannot make the file, the certificate is shown as an image to save', async () => {
  mockStudentApi({ player: { beeChosen: true }, scores: finished('stranger') });
  fakeCanvas({ png: false });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const user = userEvent.setup();
  renderApp('/units/stranger/certificate');
  await user.type(await screen.findByRole('textbox', { name: 'השם שלך' }), 'נועה');
  await user.click(screen.getByRole('button', { name: 'ליצור תעודה' }));
  await user.click(await screen.findByRole('button', { name: 'הורדת התעודה' }));
  expect(await screen.findByRole('img', { name: 'התעודה כתמונה' })).toHaveAttribute(
    'src',
    'data:image/png;base64,AA==',
  );
  expect(document.querySelector('#saved')).toHaveClass('on');
});
