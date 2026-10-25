import type { Store } from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import { createClient } from "redis";

const KEY_PREFIX = "mbv:rate-limit";
const DEFAULT_STARTUP_TIMEOUT_MS = 10_000;
const SHUTDOWN_TIMEOUT_MS = 2_000;

export interface SharedRateLimitStore {
  createStore: (namespace: string) => Store;
  close: () => Promise<void>;
}

export interface RedisRateLimitOptions {
  startupTimeoutMs?: number;
  onError?: (error: unknown) => void;
}

async function withTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;

  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(message)), timeoutMs);
        timer.unref();
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

function validateNamespace(namespace: string): string {
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(namespace)) {
    throw new Error("Invalid rate-limit store namespace");
  }

  return namespace.toLowerCase();
}

export async function connectSharedRateLimitStore(
  redisUrl: string,
  options: RedisRateLimitOptions = {},
): Promise<SharedRateLimitStore> {
  const client = createClient({
    url: redisUrl,
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 5_000,
      reconnectStrategy: (retries) =>
        Math.min(100 * 2 ** Math.min(retries, 5), 3_000),
    },
  });

  client.on("error", (error: unknown) => {
    options.onError?.(error);
  });

  try {
    await withTimeout(
      client.connect(),
      options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS,
      "Shared rate-limit Redis connection timed out",
    );
    await withTimeout(
      client.ping(),
      options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS,
      "Shared rate-limit Redis readiness check timed out",
    );
  } catch (error) {
    client.destroy();
    throw new Error("Shared rate-limit Redis connection failed", {
      cause: error,
    });
  }

  let closing: Promise<void> | undefined;

  return {
    createStore(namespace: string): Store {
      const safeNamespace = validateNamespace(namespace);

      return new RedisStore({
        prefix: `${KEY_PREFIX}:${safeNamespace}:`,
        sendCommand: (...args: string[]) =>
          client.sendCommand(args) as Promise<RedisReply>,
      });
    },
    close(): Promise<void> {
      closing ??= (async () => {
        if (!client.isOpen) {
          client.destroy();
          return;
        }

        try {
          await withTimeout(
            client.quit(),
            SHUTDOWN_TIMEOUT_MS,
            "Shared rate-limit Redis shutdown timed out",
          );
        } catch {
          client.destroy();
        }
      })();

      return closing;
    },
  };
}
