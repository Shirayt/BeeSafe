import { randomUUID } from 'node:crypto';
import { pinoHttp } from 'pino-http';
import type { Logger } from '../logger.ts';

export const REQUEST_ID_HEADER = 'X-Request-Id';

/* A request ID that came with the request (from a proxy, or the client) is kept when it looks like one */
const REQUEST_ID = /^[\w.:-]{1,128}$/;

/**
 * Logs every request when its response ends (method, URL, status, time), with a request ID that is also sent back in X-Request-Id, so a
 * problem a user reports can be found in the logs. `req.log` logs with the same ID.
 */
export function requestLogger(logger: Logger) {
  return pinoHttp({
    logger,
    genReqId(req, res) {
      const sent = req.headers[REQUEST_ID_HEADER.toLowerCase()];
      /* The login routes make their own: a client could put an ID number in this header, and it would be logged */
      const sensitive = /^\/api\/(auth|me\/address-form)(?:[/?]|$)/i.test(req.url ?? '');
      const id = !sensitive && typeof sent === 'string' && REQUEST_ID.test(sent) ? sent : randomUUID();
      res.setHeader(REQUEST_ID_HEADER, id);
      return id;
    },
    /* One short line per request: what was asked and how it ended. Headers stay out: they are long, and some
       will hold login secrets */
    serializers: {
      req: (req: { id: unknown; method: string; url: string }) => ({
        id: req.id,
        method: req.method,
        /* Without the query, and without an unknown path under /api/auth: either could hold an ID number */
        url: req.url.split('?')[0]?.replace(/^\/api\/auth\/(?!(?:login|logout|session)$).*/i, '/api/auth'),
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
    customLogLevel(_req, res, error) {
      if (error || res.statusCode >= 500) return 'error';
      return res.statusCode >= 400 ? 'warn' : 'info';
    },
  });
}
