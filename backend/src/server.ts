import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { attachMessagingSocket } from "./messaging/socket.js";
import { createEnvironmentContentRevalidator } from "./content/revalidation.js";
import {
  startPublishingScheduler,
  type PublishingScheduler,
} from "./content/publishing-scheduler.js";
import {
  closeDatabase,
  isDatabaseConfigured,
} from "./database/sequelize.js";
import {
  connectSharedRateLimitStore,
  type SharedRateLimitStore,
} from "./middleware/rate-limit-redis.js";
import { getStorageAdapter } from "./media/storage.js";

function redisErrorDetails(error: unknown): {
  name: string;
  code?: string;
} {
  const name = error instanceof Error ? error.name : "UnknownError";
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : undefined;

  return code ? { name, code } : { name };
}

async function start(): Promise<void> {
  let sharedRateLimitStore: SharedRateLimitStore | undefined;

  if (env.REDIS_URL) {
    try {
      sharedRateLimitStore = await connectSharedRateLimitStore(
        env.REDIS_URL,
        {
          onError: (error) => {
            logger.warn(
              { error: redisErrorDetails(error) },
              "Redis rate-limit client error",
            );
          },
        },
      );
      logger.info("Shared Redis rate limiting enabled");
    } catch (error) {
      logger.fatal(
        { error: redisErrorDetails(error) },
        "Failed to connect the shared Redis rate-limit store",
      );
      process.exitCode = 1;
      return;
    }
  } else {
    logger.warn(
      "REDIS_URL is not set; rate limits use per-process memory and are not shared",
    );
  }

  const contentRevalidator = createEnvironmentContentRevalidator();
  // Initialize storage at startup to fail fast in production if misconfigured
  try {
    const adapter = getStorageAdapter();
    const mode = adapter.providerName === "s3" ? "s3-stream" : "local-disk";
    logger.info(
      {
        storage: adapter.providerName,
        bucket: adapter.bucketName,
        region: env.S3_REGION ?? (env.S3_ENDPOINT ? "custom" : null),
        mode,
      },
      "Storage initialized",
    );
    if (env.MEDIA_PUBLIC_BASE_URL) {
      try {
        const baseHost = new URL(env.MEDIA_PUBLIC_BASE_URL).hostname;
        const apiHost = env.CORS_ORIGINS?.split(",")[0]?.trim();
        // warn if matches common patterns; just log warning generically
        logger.warn({ baseHost }, "MEDIA_PUBLIC_BASE_URL configured");
      } catch {
        // ignore
      }
    }
  } catch (error) {
    logger.fatal({ err: error }, "Failed to initialize storage");
    process.exitCode = 1;
    return;
  }

  const app = createApp({
    rateLimitStoreFactory: sharedRateLimitStore
      ? (namespace) => sharedRateLimitStore.createStore(namespace)
      : undefined,
    contentRevalidator,
  });

  let publishingScheduler: PublishingScheduler | undefined;

  if (env.CONTENT_PUBLISH_INTERVAL_MS > 0 && isDatabaseConfigured()) {
    publishingScheduler = startPublishingScheduler({
      intervalMs: env.CONTENT_PUBLISH_INTERVAL_MS,
      revalidator: contentRevalidator,
    });
    logger.info(
      { intervalMs: env.CONTENT_PUBLISH_INTERVAL_MS },
      "Scheduled content publisher enabled",
    );
  } else if (env.CONTENT_PUBLISH_INTERVAL_MS > 0) {
    logger.warn(
      "Scheduled content publishing is disabled because DATABASE_URL is not configured",
    );
  }

  const server = createServer(app);
  const messagingSocket = attachMessagingSocket(server);

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "API server listening");
  });

  server.on("error", (error) => {
    logger.fatal({ err: error }, "API server failed to start");
    void (async () => {
      await sharedRateLimitStore?.close().catch(() => {});
      process.exit(1);
    })();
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

    void (async () => {
      try {
        await messagingSocket.close();
      } catch (error) {
        logger.error(
          { err: error },
          "Error while closing the API server",
        );
      }

      const results = await Promise.allSettled([
        (async () => {
          await publishingScheduler?.stop();
          await closeDatabase();
        })(),
        sharedRateLimitStore?.close() ?? Promise.resolve(),
      ]);
      const failures = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );

      for (const failure of failures) {
        logger.error(
          { err: failure.reason },
          "Error while closing an API resource",
        );
      }

      if (failures.length > 0) {
        process.exit(1);
      }

      logger.info("API server stopped");
      process.exit(0);
    })();
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

void start();
