import { logger } from "../config/logger.js";
import {
  publishDueScheduledArticles,
  type PublishDueContentResult,
} from "./scheduled-publication.js";
import type { ContentRevalidator } from "./revalidation.js";

export interface PublishingSchedulerOptions {
  intervalMs: number;
  revalidator?: ContentRevalidator;
  now?: () => Date;
}

export interface PublishingScheduler {
  stop: () => Promise<void>;
  runNow: () => Promise<PublishDueContentResult>;
}

export function startPublishingScheduler(
  options: PublishingSchedulerOptions,
): PublishingScheduler {
  let inFlight: Promise<PublishDueContentResult> | undefined;

  function runNow(): Promise<PublishDueContentResult> {
    if (!inFlight) {
      inFlight = publishDueScheduledArticles({
        revalidator: options.revalidator,
        now: options.now?.(),
      })
        .then((result) => {
          if (result.publishedArticleIds.length > 0) {
            logger.info(
              { published: result.publishedArticleIds.length },
              "Published scheduled editorial content",
            );
          }

          if (result.skippedArticleIds.length > 0) {
            logger.warn(
              { skipped: result.skippedArticleIds.length },
              "Some due articles could not be published",
            );
          }

          return result;
        })
        .catch((error: unknown) => {
          logger.error(
            {
              errorName:
                error instanceof Error ? error.name : "UnknownError",
            },
            "Scheduled content publishing failed",
          );

          return {
            publishedArticleIds: [],
            skippedArticleIds: [],
          };
        })
        .finally(() => {
          inFlight = undefined;
        });
    }

    return inFlight;
  }

  const timer = setInterval(() => {
    void runNow();
  }, options.intervalMs);
  timer.unref();

  void runNow();

  return {
    runNow,
    async stop() {
      clearInterval(timer);
      await inFlight;
    },
  };
}
