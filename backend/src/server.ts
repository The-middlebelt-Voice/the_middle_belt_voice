import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { closeDatabase } from "./database/sequelize.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "API server listening");
});

server.on("error", (error) => {
  logger.fatal({ err: error }, "API server failed to start");
  process.exit(1);
});

let isShuttingDown = false;

function shutdown(signal: NodeJS.Signals) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  logger.info({ signal }, "Shutting down API server");

  const forceExit = setTimeout(() => {
    logger.error("Graceful shutdown timed out; forcing exit");
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS);

  forceExit.unref();

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, "Error while closing the API server");
    }

    try {
      await closeDatabase();
    } catch (databaseError) {
      logger.error(
        { err: databaseError },
        "Error while closing the database connection",
      );
      process.exit(1);
    }

    if (error) {
      process.exit(1);
    }

    logger.info("API server stopped");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
