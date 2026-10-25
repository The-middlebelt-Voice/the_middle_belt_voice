import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, resolveCorsOrigins } from "./config/env.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error-handler.js";
import { httpLogger } from "./middleware/http-logger.js";
import { healthRouter } from "./routes/health.js";

export function createApp() {
  const app = express();
  const allowedOrigins = resolveCorsOrigins(env);

  app.disable("x-powered-by");

  app.use(httpLogger);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id"],
      maxAge: 600,
    }),
  );

  app.use(
    express.json({
      limit: env.REQUEST_BODY_LIMIT,
      strict: true,
    }),
  );
  app.use(
    express.urlencoded({
      extended: false,
      limit: env.REQUEST_BODY_LIMIT,
    }),
  );

  app.use(env.API_PREFIX, healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
