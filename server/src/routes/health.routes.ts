import { Router } from 'express';

/** GET /api/health: the server is up. For a monitor, or a script waiting for the server to start */
export const healthRouter = Router().get('/', (_req, res) => {
  res.json({ status: 'ok' });
});
