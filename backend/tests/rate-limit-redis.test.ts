import { randomUUID } from "node:crypto";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createLoginRateLimiter } from "../src/middleware/rate-limit.js";
import {
  connectSharedRateLimitStore,
  type SharedRateLimitStore,
} from "../src/middleware/rate-limit-redis.js";

const testRedisUrl = process.env.TEST_REDIS_URL?.trim();
const configuredRedisUrl = process.env.REDIS_URL?.trim();

if (!testRedisUrl) {
  console.info(
    "Redis rate-limit tests skipped: set TEST_REDIS_URL to a disposable Redis instance to run them.",
  );
} else {
  const protocol = new URL(testRedisUrl).protocol;

  if (!["redis:", "rediss:"].includes(protocol)) {
    throw new Error("TEST_REDIS_URL must use redis:// or rediss://");
  }

  if (configuredRedisUrl && testRedisUrl === configuredRedisUrl) {
    throw new Error(
      "TEST_REDIS_URL must point to a disposable Redis instance, not the application REDIS_URL",
    );
  }
}

const describeRedis = describe.skipIf(!testRedisUrl);

function createLimitedApp(
  store: SharedRateLimitStore,
  namespace: string,
): express.Express {
  const app = express();
  const limiter = createLoginRateLimiter(() =>
    store.createStore(namespace),
  );

  app.post("/attempt", limiter, (_request, response) => {
    response.status(401).json({
      error: { code: "INVALID_CREDENTIALS" },
    });
  });

  app.use(
    (
      _error: unknown,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      response.status(500).json({
        error: { code: "RATE_LIMIT_STORE_UNAVAILABLE" },
      });
    },
  );

  return app;
}

describeRedis("Redis-backed rate limiting", () => {
  it("shares login counters across separate Redis clients", async () => {
    const firstStore = await connectSharedRateLimitStore(
      testRedisUrl as string,
      { startupTimeoutMs: 10_000 },
    );
    const secondStore = await connectSharedRateLimitStore(
      testRedisUrl as string,
      { startupTimeoutMs: 10_000 },
    );

    try {
      const namespace = `test-${randomUUID().slice(0, 8)}`;
      const firstApp = createLimitedApp(firstStore, namespace);
      const secondApp = createLimitedApp(secondStore, namespace);

      for (let attempt = 0; attempt < 10; attempt += 1) {
        const app = attempt % 2 === 0 ? firstApp : secondApp;
        const response = await request(app).post("/attempt");

        expect(response.status).toBe(401);
      }

      const blocked = await request(secondApp).post("/attempt").expect(429);
      expect(blocked.body.error.code).toBe("RATE_LIMITED");
      expect(blocked.headers.ratelimit).toContain("r=0");
      expect(blocked.headers["retry-after"]).toBeDefined();
    } finally {
      await Promise.all([firstStore.close(), secondStore.close()]);
    }
  });

  it("fails closed when the Redis connection is closed", async () => {
    const store = await connectSharedRateLimitStore(testRedisUrl as string, {
      startupTimeoutMs: 10_000,
    });
    const app = createLimitedApp(store, `test-${randomUUID().slice(0, 8)}`);

    await request(app).post("/attempt").expect(401);
    await store.close();

    const response = await request(app).post("/attempt").expect(500);
    expect(response.body.error.code).toBe(
      "RATE_LIMIT_STORE_UNAVAILABLE",
    );

    await expect(store.close()).resolves.toBeUndefined();
  });

  it("rejects an unavailable Redis server with a safe error", async () => {
    await expect(
      connectSharedRateLimitStore("redis://127.0.0.1:1", {
        startupTimeoutMs: 750,
      }),
    ).rejects.toThrow("Shared rate-limit Redis connection failed");
  });
});
