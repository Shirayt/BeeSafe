/**
 * The built client (`npm run build`, frontend/dist/) served by the API server itself, so the site and /api share one
 * origin: the session cookie and the origin check need that (docs/architecture.md, Login). Only when CLIENT_DIR is
 * set: in development Vite serves the client.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Router } from 'express';

/** Vite names every file in assets/ by its content, so a changed file has a new name and may be kept for good */
const ASSETS_CACHE = 'public, max-age=31536000, immutable';

export function serveClient(dir: string): Router {
  const index = join(dir, 'index.html');
  /* At start, not on the first visit: a server without its client should not look healthy */
  if (!existsSync(index)) throw new Error(`CLIENT_DIR has no index.html (${index}). Run npm run build first`);

  const router = express.Router();
  router.use(
    express.static(dir, {
      index: false,
      setHeaders: (res, path) => {
        res.set('Cache-Control', path.includes(join(dir, 'assets')) ? ASSETS_CACHE : 'no-cache');
      },
    }),
  );
  /* Every other page address is a route of the client (/units/stranger/stages/1): the same index.html, which reads
     the address. /api is left to the API, so a wrong API address is still a JSON 404 */
  router.get('/{*page}', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.set('Cache-Control', 'no-cache').sendFile(index);
  });
  return router;
}
