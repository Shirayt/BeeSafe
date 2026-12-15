/* The app, built from its services so the tests can pass their own */
import express, { type NextFunction, type Request, type Response } from 'express';
import { demoUser } from './middleware/user.ts';
import { apiRoutes } from './routes/api.ts';
import type { ProgressService } from './services/progress.ts';
import type { UnitsService } from './services/units.ts';

export function createApp(services: { units: UnitsService; progress: ProgressService }) {
  return express()
    .disable('x-powered-by')
    .use(express.json({ limit: '16kb' }))
    .use('/api', demoUser, apiRoutes(services))
    .use((_req: Request, res: Response) => void res.status(404).json({ error: 'not found' }))
    .use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
      if (error.status && error.status < 500)
        return void res.status(error.status).json({ error: error.message });
      console.error(error);
      res.status(500).json({ error: 'server error' });
    });
}
