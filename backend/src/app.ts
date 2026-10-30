import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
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
import { createPublicMediaRouter } from "./routes/public-media.js";
import publicAnalyticsRouter from "./routes/public-analytics.js";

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
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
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
        "X-MBV-Visitor",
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

  // Serve media files. In production S3 is required and served via this route
  // (or via CDN if MEDIA_PUBLIC_BASE_URL is set). In development, falls back
  // to local disk when S3 is not configured.
  app.use(`${env.API_PREFIX}/media`, createPublicMediaRouter());

  app.use(`${env.API_PREFIX}/analytics`, publicAnalyticsRouter);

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
