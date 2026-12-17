import { createApp } from './app.ts';
import { ConfigError, readConfig } from './config.ts';
import { createPool } from './db.ts';
import { describeError, logger } from './utils/logger.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function start(): void {
  let config;
  try {
    config = readConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      logger.error('config.invalid', { detail: error.problems.join('; ') });
      process.exit(1);
    }
    throw error;
  }

  const pool = createPool(config, logger);
  const app = createApp({ config, db: pool, logger });
  const server = app.listen(config.port, config.host, () => {
    logger.info('server.listening', { host: config.host, port: config.port, env: config.env });
  });
  server.on('error', (error) => {
    logger.error('server.error', describeError(error));
    process.exit(1);
  });

  let stopping = false;
  const shutdown = (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info('server.stopping', { signal });
    setTimeout(() => {
      logger.error('server.shutdown_timeout', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    server.close((closeError) => {
      if (closeError) logger.error('server.close_error', describeError(closeError));
      pool
        .end()
        .then(() => {
          logger.info('server.stopped');
          process.exit(closeError ? 1 : 0);
        })
        .catch((error: unknown) => {
          logger.error('db.close_error', describeError(error));
          process.exit(1);
        });
    });
    server.closeIdleConnections();
  };
  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    shutdown('SIGINT');
  });
}

start();
