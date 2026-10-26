import "../models/index.js";
import { Op } from "sequelize";
import { recordAuditEvent } from "../auth/audit-service.js";
import { getSequelize } from "../database/sequelize.js";
import { logger } from "../config/logger.js";
import { ApiError } from "../errors/api-error.js";
import { Article } from "../models/article.js";
import { sendArticleAlerts } from "../email/article-alerts.js";
import {
  articleRevalidationTags,
  assertArticleReadyForPublication,
} from "./article-service.js";
import {
  revalidateSafely,
  type ContentRevalidator,
} from "./revalidation.js";

export interface PublishDueContentOptions {
  now?: Date;
  revalidator?: ContentRevalidator;
}

export interface PublishDueContentResult {
  publishedArticleIds: string[];
  skippedArticleIds: string[];
}

export async function publishDueScheduledArticles(
  options: PublishDueContentOptions = {},
): Promise<PublishDueContentResult> {
  const now = options.now ?? new Date();
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const articles = await Article.findAll({
      where: {
        status: "scheduled",
        scheduledFor: { [Op.ne]: null, [Op.lte]: now },
        archivedAt: null,
      },
      order: [
        ["scheduledFor", "ASC"],
        ["id", "ASC"],
      ],
      limit: 100,
      transaction,
      lock: transaction.LOCK.UPDATE,
      skipLocked: true,
    });

    const publishedArticleIds: string[] = [];
    const skippedArticleIds: string[] = [];
    const categoryIds = new Set<string>();

    for (const article of articles) {
      try {
        await assertArticleReadyForPublication(article, transaction);
      } catch (error) {
        if (
          error instanceof ApiError &&
          ["ARTICLE_NOT_READY", "CATEGORY_INACTIVE"].includes(error.code)
        ) {
          skippedArticleIds.push(article.id);
          logger.warn(
            { articleId: article.id },
            "Skipped a due article because it is no longer ready for publication",
          );
          continue;
        }

        throw error;
      }

      const previousStatus = article.status;
      const publishedAt = now;

      article.status = "published";
      article.publishedAt = publishedAt;
      article.scheduledFor = null;
      article.archivedAt = null;
      await article.save({ transaction });

      await recordAuditEvent({
        actorId: null,
        action: "article.published",
        entityType: "article",
        entityId: article.id,
        metadata: {
          previousStatus,
          status: article.status,
          categoryId: article.categoryId,
          publishedAt: publishedAt.toISOString(),
          source: "scheduler",
        },
        transaction,
      });

      publishedArticleIds.push(article.id);
      categoryIds.add(article.categoryId);
    }

    return {
      publishedArticleIds,
      skippedArticleIds,
      categoryIds: [...categoryIds],
    };
  });

  if (result.publishedArticleIds.length > 0) {
    const tags = result.publishedArticleIds.flatMap((articleId) =>
      articleRevalidationTags(articleId, result.categoryIds),
    );

    await revalidateSafely(options.revalidator, tags);

    // Fan out article-alert emails for each newly published article.
    // Fire-and-forget so a failing email service does not block the scheduler.
    for (const articleId of result.publishedArticleIds) {
      void sendArticleAlerts(articleId).catch((error) => {
        logger.error(
          { err: error, articleId },
          "Article alert fan-out failed for scheduled publication",
        );
      });
    }
  }

  return {
    publishedArticleIds: result.publishedArticleIds,
    skippedArticleIds: result.skippedArticleIds,
  };
}
