// The app as the server builds it, on a memory store, and a logger whose lines the tests can read.
import { Writable } from 'node:stream';
import express, { type Express } from 'express';
import { pino } from 'pino';
import { createApp } from '../../src/app.ts';
import { createContainer, type Container, type ContainerOptions } from '../../src/container.ts';
import type { ErrorBody } from '../../src/errors/app-error.ts';
import type { Logger } from '../../src/logger.ts';
import { errorHandler, notFound } from '../../src/middleware/error-handler.ts';
import { requestLogger } from '../../src/middleware/request-logger.ts';

export const CLIENT_ORIGIN = 'http://localhost:5173';

/** A logger that keeps its lines, parsed, in `lines` */
export function memoryLogger(): { logger: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      done();
    },
  });
  return { logger: pino({ level: 'debug' }, stream), lines };
}

export async function testContainer(logger: Logger, options: ContainerOptions = {}): Promise<Container> {
  return createContainer({ DATA_STORE: 'memory', DATA_FILE: '' }, logger, options);
}

/** The whole API on a memory store, empty but for the ready-made content */
export async function testApp(
  options: ContainerOptions = {},
): Promise<{ app: Express; lines: Record<string, unknown>[] }> {
  const { logger, lines } = memoryLogger();
  const app = createApp({
    config: { CLIENT_ORIGIN, TRUST_PROXY_HOPS: 0 },
    container: await testContainer(logger, options),
    logger,
  });
  return { app, lines };
}

/**
 * A small app with the API's request logger and error handling around the given routes, for testing a
 * middleware or a helper on its own
 */
export function appWith(routes: (app: Express) => void, logger: Logger = memoryLogger().logger): Express {
  const app = express();
  app.use(requestLogger(logger));
  app.use(express.json());
  routes(app);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

/** The error in a response's body, typed. Supertest gives the body untyped */
export const errorOf = (response: { body: unknown }): ErrorBody['error'] =>
  (response.body as ErrorBody).error;
