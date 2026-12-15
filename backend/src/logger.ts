import { pino, type Logger } from 'pino';
import type { Config } from './config/env.ts';

export type { Logger };

/**
 * The server's logger (pino): one JSON object per line, which log tools read. In development the lines are
 * printed readably instead (pino-pretty). Headers that will carry login secrets are never written.
 */
export function createLogger({ LOG_LEVEL, NODE_ENV }: Pick<Config, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: LOG_LEVEL,
    redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    ...(NODE_ENV === 'development' && {
      transport: {
        target: 'pino-pretty',
        options: { translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
      },
    }),
  });
}
