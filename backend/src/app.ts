/**
 * Builds the Express app: the middleware every request goes through, the routes, then the handlers of what is
 * left (no route, an error). The tests build it too, with their own container, so they test the same app.
 */
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Config } from './config/env.ts';
import type { Container } from './container.ts';
import { serveClient } from './http/serve-client.ts';
import type { Logger } from './logger.ts';
import { errorHandler, notFound } from './middleware/error-handler.ts';
import { checkOrigin, requireTeacher } from './middleware/session.ts';
import { REQUEST_ID_HEADER, requestLogger } from './middleware/request-logger.ts';
import { authRouter } from './routes/auth.routes.ts';
import { classAssignmentsRouter } from './routes/class-assignments.routes.ts';
import { classInsightsRouter } from './routes/class-insights.routes.ts';
import { classLessonsRouter } from './routes/class-lessons.routes.ts';
import { feedRouter } from './routes/feed.routes.ts';
import { healthRouter } from './routes/health.routes.ts';
import { meRouter } from './routes/me.routes.ts';
import { queenbRouter } from './routes/queenb.routes.ts';
import { carriesUnitDocument, unitsRouter } from './routes/units.routes.ts';

/** The largest JSON body the API reads. A unit, the largest thing it is sent, is about 20 kB */
export const BODY_LIMIT = '100kb';

export interface AppDependencies {
  config: Pick<Config, 'CLIENT_ORIGIN' | 'TRUST_PROXY_HOPS' | 'CLIENT_DIR' | 'SUPABASE_URL'>;
  container: Pick<Container, 'controllers'>;
  logger: Logger;
}

export function createApp({ config, container, logger }: AppDependencies): Express {
  const app = express();
  /* req.ip, which the login limit counts by: the user's address, not that of the proxy in front of the server */
  app.set('trust proxy', config.TRUST_PROXY_HOPS);

  app.use(requestLogger(logger));
  /* Security headers. helmet's default CSP lets a page load only from its own origin, which fits the API and the
     built client. The client also shows photos from the project's Supabase storage */
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': [
            "'self'",
            'data:',
            ...(config.SUPABASE_URL ? [new URL(config.SUPABASE_URL).origin] : []),
          ],
        },
      },
    }),
  );
  /* Only the client may call the API from a browser */
  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      allowedHeaders: ['Content-Type', REQUEST_ID_HEADER],
      exposedHeaders: [REQUEST_ID_HEADER, 'Location'],
      maxAge: 600,
    }),
  );
  /* PATCH /api/me is a JSON Merge Patch, which has its own media type; plain JSON is taken too */
  /* A route that carries a unit document reads its own, larger body, after it has checked that a teacher is asking. Which
     requests are its is decided by Express's own matching of the mount (so /validate/ and another case count, exactly as
     they reach the route), and not by comparing the URL as text */
  const readsOwnBody = new WeakSet<object>();
  app.use('/api/units', (req, _res, next) => {
    if (carriesUnitDocument(req.method, req.path)) readsOwnBody.add(req);
    next();
  });
  app.use(
    express.json({
      limit: BODY_LIMIT,
      type: (req) =>
        !readsOwnBody.has(req) &&
        /^application\/(json|merge-patch\+json)\b/i.test(req.headers['content-type'] ?? ''),
    }),
  );
  /* Every answer is about the player asking, or about now: no browser or proxy may keep one */
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/health', healthRouter);
  /* Before /api/me: it has /api/me/address-form, which needs a session */
  app.use('/api', authRouter(container.controllers.auth, config.CLIENT_ORIGIN));
  app.use('/api', container.controllers.auth.authenticate, checkOrigin(config.CLIENT_ORIGIN));
  app.use('/api/units', unitsRouter(container.controllers.units));
  app.use('/api/me', meRouter(container.controllers.me));
  app.use('/api/queenb', queenbRouter(container.controllers.queenb));
  app.use('/api/feed', requireTeacher, feedRouter(container.controllers.feed));
  app.use(
    '/api/teacher/classes',
    requireTeacher,
    classAssignmentsRouter(container.controllers.classAssignments),
  );
  app.use('/api/teacher/classes', requireTeacher, classInsightsRouter(container.controllers.classInsights));
  app.use('/api/teacher/classes', requireTeacher, classLessonsRouter(container.controllers.classLessons));
  if (config.CLIENT_DIR) app.use(serveClient(config.CLIENT_DIR));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
