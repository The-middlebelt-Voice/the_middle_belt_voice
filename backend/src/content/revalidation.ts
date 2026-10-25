import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export type ContentRevalidator = (tags: string[]) => Promise<void>;

interface ContentRevalidatorOptions {
  url?: string;
  secret?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const noopRevalidator: ContentRevalidator = async () => {};

function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags)].filter((tag) => tag.length > 0).slice(0, 20);
}

export function createContentRevalidator(
  options: ContentRevalidatorOptions,
): ContentRevalidator {
  const { url, secret, timeoutMs = 3_000, fetchImpl = fetch } = options;

  if (!url || !secret) {
    return noopRevalidator;
  }

  return async (tags) => {
    const normalizedTags = normalizeTags(tags);

    if (normalizedTags.length === 0) {
      return;
    }

    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Revalidation-Secret": secret,
      },
      body: JSON.stringify({ tags: normalizedTags }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw new Error(
        `Public content revalidation failed with status ${response.status}`,
      );
    }
  };
}

export function createEnvironmentContentRevalidator(): ContentRevalidator {
  return createContentRevalidator({
    url: env.CONTENT_REVALIDATION_URL,
    secret: env.CONTENT_REVALIDATION_SECRET,
  });
}

export async function revalidateSafely(
  revalidator: ContentRevalidator | undefined,
  tags: string[],
  requestId?: string,
): Promise<void> {
  if (!revalidator) {
    return;
  }

  try {
    await revalidator(tags);
  } catch (error) {
    logger.warn(
      {
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
      "Public content revalidation failed after a successful editorial write",
    );
  }
}
