import { afterEach, expect, test, vi } from 'vitest';
import { canvasToPng, downloadBlob } from './download.ts';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test('a blob is downloaded through a link with its file name, and its URL is freed after', () => {
  vi.useFakeTimers();
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:certificate');
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
  const clicked: { href: string; download: string }[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ href: this.href, download: this.download });
  });
  const blob = new Blob(['png'], { type: 'image/png' });

  downloadBlob(blob, 'תעודה-נועה.png');
  expect(create).toHaveBeenCalledWith(blob);
  expect(clicked).toEqual([{ href: 'blob:certificate', download: 'תעודה-נועה.png' }]);
  expect(document.querySelector('a[download]')).toBeNull();
  expect(revoke).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(revoke).toHaveBeenCalledWith('blob:certificate');
});

test('a canvas becomes a PNG, or the promise rejects when the browser cannot make one', async () => {
  const canvas = document.createElement('canvas');
  const png = new Blob(['png'], { type: 'image/png' });
  const toBlob = vi.spyOn(canvas, 'toBlob').mockImplementation((done) => {
    done(png);
  });
  await expect(canvasToPng(canvas)).resolves.toBe(png);
  expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png');
  toBlob.mockImplementation((done) => {
    done(null);
  });
  await expect(canvasToPng(canvas)).rejects.toThrow('PNG');
});
