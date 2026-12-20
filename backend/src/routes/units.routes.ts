import express, { Router, type RequestHandler } from 'express';
import { requireTeacher } from '../middleware/session.ts';

/**
 * The most a unit document sent to the API may be. A whole unit is up to about 100 kB in Hebrew and more in Arabic (two bytes
 * a letter), so this is above the API's own limit, and only for the routes that carry one, and only for teachers: the check of
 * who is asking comes before the body is read. A document over it is a 413
 */
export const UNIT_BODY_LIMIT = '512kb';

/** The handlers of /api/units. The live app and the version 5 demo each have their own controller with these names */
export interface UnitsHandlers {
  list: RequestHandler;
  get: RequestHandler;
  create: RequestHandler;
  validate: RequestHandler;
  /** Only the version 5 demo edits a unit */
  update?: RequestHandler;
  /** Only the version 5 demo writes drafts with the AI */
  generate?: RequestHandler;
  /** Only the version 5 server publishes a teacher's draft */
  publish?: RequestHandler;
}

/**
 * Whether a request to /api/units (its `method` and its `path` under that mount) carries a unit document, and so is read
 * with UNIT_BODY_LIMIT by its own route (app.ts leaves it out of the general parser). Express decides which requests reach
 * the route, so this only names the routes: a trailing slash or another case does not change the limit
 */
export function carriesUnitDocument(method: string, path: string, v5: boolean): boolean {
  const route = path.replace(/\/+$/, '').toLowerCase();
  if (method === 'POST') return route === '/validate' || (v5 && route === '');
  return v5 && method === 'PUT' && /^\/[^/]+$/.test(route);
}

/** /api/units */
export const unitsRouter = (units: UnitsHandlers): Router => {
  const router = Router()
    .get('/', units.list)
    .post('/', requireTeacher, express.json({ limit: UNIT_BODY_LIMIT }), units.create)
    .post('/validate', requireTeacher, express.json({ limit: UNIT_BODY_LIMIT }), units.validate)
    .get('/:unitId', units.get);
  /* A small request: the general JSON parser reads it, after the session and the role are known */
  if (units.generate) router.post('/generate', requireTeacher, units.generate);
  if (units.publish) router.post('/:unitId/publish', requireTeacher, units.publish);
  if (units.update)
    router.put('/:unitId', requireTeacher, express.json({ limit: UNIT_BODY_LIMIT }), units.update);
  return router;
};
