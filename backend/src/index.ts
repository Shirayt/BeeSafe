// Starts the API server: reads the settings, builds the container and the app, and listens. Run it with
// `npm run dev` (restarts on every change) or `npm start`.
import { createApp } from './app.ts';
import { ConfigError, loadConfig, type Config } from './config/env.ts';
import { createContainer } from './container.ts';
import { createV5Container, createV5DemoContainer } from './container-v5.ts';
import { createLogger } from './logger.ts';
import { startServer } from './server.ts';

/* How long a stop waits for open requests to end before it ends the process anyway */
const SHUTDOWN_TIMEOUT_MS = 10_000;

function loadConfigOrExit(): Config {
  try {
    return loadConfig();
  } catch (error) {
    /* There is no logger before there are settings */
    console.error(error instanceof ConfigError ? error.message : error);
    process.exit(1);
  }
}

const config = loadConfigOrExit();
const logger = createLogger(config);

/* A bug that nothing caught: log it as fatal, with its stack, and stop. The process cannot be trusted to go on */
for (const event of ['uncaughtException', 'unhandledRejection'] as const)
  process.on(event, (error: unknown) => {
    logger.fatal({ err: error }, event);
    process.exit(1);
  });

try {
  /* One mode at a time: the version 5 demo (UNITS_V5_DEMO, in memory), the version 5 server (UNITS_V5, Postgres) or the
     live app */
  const container = config.UNITS_V5_DEMO
    ? await createV5DemoContainer(config, logger)
    : config.UNITS_V5
      ? await createV5Container(config, logger)
      : await createContainer(config, logger);
  const app = createApp({ config, container, logger });
  const server = await startServer(app, { host: config.HOST, port: config.PORT, logger });

  /* Ctrl+C in a terminal (SIGINT), or a stop from a process manager (SIGTERM): let the open requests end, then exit */
  const shutDown = (signal: NodeJS.Signals) => {
    logger.info(`${signal}: stopping`);
    setTimeout(() => {
      logger.error('Open requests did not end in time; stopping anyway');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    server.stop().then(
      () => process.exit(0),
      (error: unknown) => {
        logger.error({ err: error }, 'The server did not stop cleanly');
        process.exit(1);
      },
    );
  };
  process.once('SIGINT', shutDown);
  process.once('SIGTERM', shutDown);
} catch (error) {
  logger.fatal({ err: error }, 'The server could not start');
  process.exit(1);
}
