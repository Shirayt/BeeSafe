import express from 'express';
import { expect, test } from 'vitest';
import { startServer } from '../src/server.ts';
import { memoryLogger } from './fixtures/app.ts';

const listenOn = { host: '127.0.0.1', port: 0 };

test('listens, and stop lets a request that is still open end before the server closes', async () => {
  let release: (() => void) | undefined;
  const app = express().get('/slow', async (_req, res) => {
    await new Promise<void>((resolve) => (release = resolve));
    res.json({ done: true });
  });
  const server = await startServer(app, { ...listenOn, logger: memoryLogger().logger });
  const slow = fetch(`${server.url}/slow`);
  await new Promise((resolve) => setTimeout(resolve, 50));
  const stopped = server.stop();
  let stoppedYet = false;
  void stopped.then(() => (stoppedYet = true));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(stoppedYet).toBe(false);
  release?.();
  expect(await (await slow).json()).toEqual({ done: true });
  await stopped;
  await expect(fetch(`${server.url}/slow`)).rejects.toThrow();
});

test('rejects when it cannot listen, as on a port that is taken', async () => {
  const first = await startServer(express(), { ...listenOn, logger: memoryLogger().logger });
  const port = Number(new URL(first.url).port);
  await expect(startServer(express(), { ...listenOn, port, logger: memoryLogger().logger })).rejects.toThrow(
    /EADDRINUSE/,
  );
  await first.stop();
});

test('an error after it started is logged, and the server goes on', async () => {
  const { logger, lines } = memoryLogger();
  const app = express().get('/up', (_req, res) => res.json({ up: true }));
  let emit: ((error: Error) => void) | undefined;
  const listen = app.listen.bind(app);
  app.listen = ((...args: Parameters<typeof listen>) => {
    const server = listen(...args);
    emit = (error) => server.emit('error', error);
    return server;
  }) as typeof app.listen;
  const server = await startServer(app, { ...listenOn, logger });
  emit?.(new Error('later'));
  expect(lines).toContainEqual(
    expect.objectContaining({
      msg: 'Server error',
      err: expect.objectContaining({ message: 'later' }) as unknown,
    }),
  );
  expect(await (await fetch(`${server.url}/up`)).json()).toEqual({ up: true });
  await server.stop();
});
