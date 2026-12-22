import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { renderWithProviders } from '../test/render.tsx';
import { Button } from './Button.tsx';
import { ProgressHexagon } from './ProgressHexagon.tsx';

test('a button clicks, a disabled one does not, and with `to` it is a link', async () => {
  const click = vi.fn();
  renderWithProviders(
    <>
      <Button onClick={click}>Go</Button>
      <Button disabled onClick={click}>
        Wait
      </Button>
      <Button to="/elsewhere">Away</Button>
    </>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Go' }));
  await user.click(screen.getByRole('button', { name: 'Wait' }));
  expect(click).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute('type', 'button');
  expect(screen.getByRole('link', { name: 'Away' })).toHaveAttribute('href', '/elsewhere');
});

test('the honey of a hexagon fills from the bottom to k/4 of its height', () => {
  renderWithProviders(
    <>
      {[0, 1, 4].map((value) => (
        <ProgressHexagon key={value} value={value} total={4} label={`${String(value)} of 4`} />
      ))}
    </>,
  );
  const honey = (name: string) => {
    const rect = screen.getByRole('img', { name }).querySelector('rect');
    return [rect?.getAttribute('y'), rect?.getAttribute('height')];
  };
  expect(honey('0 of 4')).toEqual(['38', '0']);
  expect(honey('1 of 4')).toEqual(['29', '9']);
  expect(honey('4 of 4')).toEqual(['2', '36']);
});
