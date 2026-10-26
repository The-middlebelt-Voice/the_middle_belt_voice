import "../models/index.js";
import { Op } from "sequelize";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";
import { createOpaqueToken } from "../auth/tokens.js";
import { ArticleAlertSent } from "../models/article-alert-sent.js";
import { Article } from "../models/article.js";
import { Category } from "../models/category.js";
import { EmailSubscription } from "../models/email-subscription.js";
import { SubscriptionCategory } from "../models/subscription-category.js";
import { SubscriptionToken } from "../models/subscription-token.js";
import { sendArticleAlertEmail } from "./service.js";

const MANAGE_TOKEN_TTL_MS = 7 * 24 * 60 * 60_000;
const UNSUBSCRIBE_TOKEN_TTL_MS = 90 * 24 * 60 * 60_000;
import { hashToken } from "../auth/tokens.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getSiteBaseUrl(): string {
  if (env.EMAIL_SITE_BASE_URL) {
    return env.EMAIL_SITE_BASE_URL.replace(/\/$/, "");
  }
  const corsOrigin = (env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")[0]
    ?.trim();
  return corsOrigin?.replace(/\/$/, "") ?? "http://localhost:3000";
}

/**
 * Creates a single-use subscription token for the given purpose.
 * Returns the raw (unhashed) token.
 */
async function issueToken(
  subscriptionId: string,
  purpose: "manage_preferences" | "unsubscribe",
): Promise<string> {
  const rawToken = createOpaqueToken();
  const expiresAt = new Date(
    Date.now() +
      (purpose === "manage_preferences"
        ? MANAGE_TOKEN_TTL_MS
        : UNSUBSCRIBE_TOKEN_TTL_MS),
  );

  await SubscriptionToken.create({
    subscriptionId,
    tokenHash: hashToken(rawToken),
    purpose,
    expiresAt,
    usedAt: null,
  });

  return rawToken;
}

// ─── Fan-out ──────────────────────────────────────────────────────────────────

export interface ArticleAlertResult {
  articleId: string;
  dispatched: number;
  skipped: number;
  failed: number;
}

/**
 * Finds all active subscribers for the given article's category, skips those
 * who have already received this alert (via the unique constraint on
 * article_alerts_sent), and sends an article alert email to each eligible
 * subscriber.
 *
 * This function is designed to be called after an article is published.
 * Errors from individual email sends are logged but do not abort the fan-out.
 */
export async function sendArticleAlerts(
  articleId: string,
): Promise<ArticleAlertResult> {
  const article = await Article.findByPk(articleId, {
    include: [
      { model: Category, as: "category", required: false },
    ],
    attributes: [
      "id",
      "title",
      "slug",
      "excerpt",
      "byline",
      "categoryId",
      "status",
    ],
  });

  if (!article) {
    logger.warn({ articleId }, "sendArticleAlerts: article not found");
    return { articleId, dispatched: 0, skipped: 0, failed: 0 };
  }

  if (article.status !== "published") {
    logger.warn(
      { articleId, status: article.status },
      "sendArticleAlerts: article is not published — skipping",
    );
    return { articleId, dispatched: 0, skipped: 0, failed: 0 };
  }

  if (!article.categoryId) {
    return { articleId, dispatched: 0, skipped: 0, failed: 0 };
  }

  // Find active subscribers for this category who have not already received
  // an alert for this article.
  const alreadySentIds = await ArticleAlertSent.findAll({
    where: { articleId },
    attributes: ["subscriptionId"],
  }).then((rows) => rows.map((r) => r.subscriptionId));

  const subscriptionQuery: Record<string, unknown> = {
    status: "active",
  };

  // Exclude subscriptions that already received this article.
  if (alreadySentIds.length > 0) {
    subscriptionQuery.id = { [Op.notIn]: alreadySentIds };
  }

  // Find subscriptions that include this article's category.
  const eligibleSubscriptionIds = await SubscriptionCategory.findAll({
    where: { categoryId: article.categoryId },
    attributes: ["subscriptionId"],
  }).then((rows) => rows.map((r) => r.subscriptionId));

  if (eligibleSubscriptionIds.length === 0) {
    return { articleId, dispatched: 0, skipped: 0, failed: 0 };
  }

  // Combine: active subscriptions that follow this category and haven't
  // received this alert.
  const subscriptions = await EmailSubscription.findAll({
    where: {
      ...subscriptionQuery,
      id: {
        [Op.in]: eligibleSubscriptionIds,
        ...(alreadySentIds.length > 0
          ? { [Op.notIn]: alreadySentIds }
          : {}),
      },
    },
    attributes: ["id", "email"],
  });

  if (subscriptions.length === 0) {
    return { articleId, dispatched: 0, skipped: alreadySentIds.length, failed: 0 };
  }

  const base = getSiteBaseUrl();
  const articleUrl = `${base}/news/${encodeURIComponent(article.slug)}`;
  const categoryName = article.category?.name ?? "General";
  const articleTitle = article.title;
  const articleExcerpt = article.excerpt ?? null;
  const authorByline = article.byline ?? null;

  let dispatched = 0;
  let failed = 0;

  // Fan out — each subscription gets its own manage/unsubscribe tokens so
  // clicking an unsubscribe link only affects that specific subscriber.
  for (const subscription of subscriptions) {
    try {
      const [manageToken, unsubscribeToken] = await Promise.all([
        issueToken(subscription.id, "manage_preferences"),
        issueToken(subscription.id, "unsubscribe"),
      ]);

      const manageUrl = `${base}/subscribe/manage?token=${encodeURIComponent(manageToken)}`;
      const unsubscribeUrl = `${base}/subscribe/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

      const result = await sendArticleAlertEmail(subscription.email, {
        articleTitle,
        articleExcerpt,
        articleUrl,
        categoryName,
        authorByline,
        manageUrl,
        unsubscribeUrl,
      });

      // Record the send to prevent duplicates on retries.
      await ArticleAlertSent.create({
        articleId,
        subscriptionId: subscription.id,
        providerMessageId: result.messageId ?? null,
      });

      dispatched++;
    } catch (error) {
      // UniqueConstraintError means a concurrent process already sent this
      // alert — treat as skipped rather than failed.
      const isConstraintError =
        error &&
        typeof error === "object" &&
        "name" in error &&
        String((error as { name: unknown }).name).includes("UniqueConstraintError");

      if (isConstraintError) {
        logger.debug(
          { articleId, subscriptionId: subscription.id },
          "Article alert already recorded — concurrent send, skipping",
        );
      } else {
        logger.error(
          { err: error, articleId, subscriptionId: subscription.id },
          "Failed to send article alert to subscriber",
        );
        failed++;
      }
    }
  }

  logger.info(
    { articleId, dispatched, skipped: alreadySentIds.length, failed },
    "Article alert fan-out complete",
  );

  return { articleId, dispatched, skipped: alreadySentIds.length, failed };
}
