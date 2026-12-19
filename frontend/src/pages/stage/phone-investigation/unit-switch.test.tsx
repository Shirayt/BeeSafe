// Stage 1 gets its case from the unit the server sends, so the unit in the address is what decides the story:
// the same app, the same page, and two units give two different investigations.
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';

const START = 'בואו נתחיל בחקירה!';

test('the unit in the address picks the investigation: Noa’s, then the missing package', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const noa = renderApp('/units/stranger/stages/1');
  await screen.findByRole('button', { name: START });
  expect(screen.queryByText('החבילה שנעלמה')).toBeNull();
  const noaTexts = document.body.textContent;
  noa.unmount();

  renderApp('/units/missing-package/stages/1');
  await screen.findByRole('button', { name: START });
  expect(screen.getAllByText('החבילה שנעלמה').length).toBeGreaterThanOrEqual(1);
  expect(document.body.textContent).not.toBe(noaTexts);
});
