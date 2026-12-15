import type { Express } from 'express';
import type { Logger } from './logger.ts';

export interface RunningServer {
  /** Where it listens, such as http://127.0.0.1:3000 */
  url: string;
  /**
   * Stops taking requests, closes the idle connections, and resolves when the open requests have ended. A write
   * to the data file is part of its request, so none is cut in half
   */
  stop: () => Promise<void>;
}

/** Starts listening; rejects when it cannot, for example when the port is taken */
export function startServer(
  app: Express,
  { host, port, logger }: { host: string; port: number; logger: Logger },
) {
  return new Promise<RunningServer>((resolve, reject) => {
    const server = app.listen(port, host);
    server.once('error', reject);
    server.once('listening', () => {
      /* From here an error is not about starting: it is logged, and the server goes on */
      server.off('error', reject);
      server.on('error', (error) => {
        logger.error({ err: error }, 'Server error');
      });
      const address = server.address();
      const url = `http://${host}:${String(typeof address === 'object' && address ? address.port : port)}`;
      logger.info(`The API is at ${url}/api`);
      resolve({
        url,
        stop: () =>
          new Promise<void>((done, fail) => {
            server.close((error) => {
              if (error) fail(error);
              else done();
            });
            server.closeIdleConnections();
          }),
      });
    });
  });
}
