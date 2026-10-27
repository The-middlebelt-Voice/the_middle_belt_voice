import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { join } from "node:path";
import { env, resolveCorsOrigins } from "./config/env.js";
import {
  createEnvironmentContentRevalidator,
  type ContentRevalidator,
} from "./content/revalidation.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error-handler.js";
import { httpLogger } from "./middleware/http-logger.js";
import type { RateLimitStoreFactory } from "./middleware/rate-limit.js";
import { createLazyAdminRouter } from "./routes/admin-lazy.js";
import { createLazyPublicContentRouter } from "./routes/content-lazy.js";
import { createEmailWebhookRouter } from "./routes/email-webhooks.js";
import { healthRouter } from "./routes/health.js";

export interface AppOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
  contentRevalidator?: ContentRevalidator;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const allowedOrigins = resolveCorsOrigins(env);
  const contentRevalidator =
    options.contentRevalidator ?? createEnvironmentContentRevalidator();

  app.disable("x-powered-by");

  if (env.TRUST_PROXY_HOPS > 0) {
    app.set("trust proxy", env.TRUST_PROXY_HOPS);
  }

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
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Request-Id",
        "X-CSRF-Token",
      ],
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
  app.use(cookieParser());

  app.use(env.API_PREFIX, healthRouter);
  app.use(
    env.API_PREFIX,
    createLazyPublicContentRouter({
      rateLimitStoreFactory: options.rateLimitStoreFactory,
    }),
  );
  app.use(
    `${env.API_PREFIX}/webhooks`,
    createEmailWebhookRouter(),
  );

  // Serve locally-uploaded media files in development (when S3_BUCKET is not
  // set). In production, files are served directly from S3 / CDN.
  // This route must come before the admin router so it is not gated by auth.
  if (!env.S3_BUCKET) {
    app.use(
      `${env.API_PREFIX}/media`,
      express.static(join(process.cwd(), "storage"), {
        // No directory listing, no dot-files, no ETag to avoid stale cache.
        index: false,
        dotfiles: "deny",
        etag: false,
        maxAge: "1d",
      }),
    );
  }

  app.use(
    `${env.API_PREFIX}/admin`,
    createLazyAdminRouter({
      ...options,
      revalidator: contentRevalidator,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
