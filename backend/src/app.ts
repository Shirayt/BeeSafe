/**
 * Builds the Express app: the middleware every request goes through, the routes, then the handlers of what is
 * left (no route, an error). The tests build it too, with their own container, so they test the same app.
 */
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Config } from './config/env.ts';
import type { Container } from './container.ts';
import type { Logger } from './logger.ts';
import { errorHandler, notFound } from './middleware/error-handler.ts';
import { PLAYER_ID_HEADER } from './middleware/player-id.ts';
import { REQUEST_ID_HEADER, requestLogger } from './middleware/request-logger.ts';
import { feedRouter } from './routes/feed.routes.ts';
import { healthRouter } from './routes/health.routes.ts';
import { meRouter } from './routes/me.routes.ts';
import { unitsRouter } from './routes/units.routes.ts';

/** The largest JSON body the API reads. A unit, the largest thing it is sent, is about 20 kB */
export const BODY_LIMIT = '100kb';

export interface AppDependencies {
  config: Pick<Config, 'CLIENT_ORIGIN'>;
  container: Container;
  logger: Logger;
}

export function createApp({ config, container, logger }: AppDependencies): Express {
  const app = express();

  app.use(requestLogger(logger));
  /* Security headers. The API sends only JSON, so the default CSP (nothing may load) fits it */
  app.use(helmet());
  /* Only the client may call the API from a browser */
  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      allowedHeaders: ['Content-Type', PLAYER_ID_HEADER, REQUEST_ID_HEADER],
      exposedHeaders: [REQUEST_ID_HEADER, 'Location'],
      maxAge: 600,
    }),
  );
  /* PATCH /api/me is a JSON Merge Patch, which has its own media type; plain JSON is taken too */
  app.use(express.json({ limit: BODY_LIMIT, type: ['application/json', 'application/merge-patch+json'] }));
  /* Every answer is about the player asking, or about now: no browser or proxy may keep one */
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/health', healthRouter);
  app.use('/api/units', unitsRouter(container.controllers.units));
  app.use('/api/me', meRouter(container.controllers.me));
  app.use('/api/feed', feedRouter(container.controllers.feed));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
