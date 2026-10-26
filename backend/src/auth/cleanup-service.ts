import { Op } from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import { AdminPasswordResetToken } from "../models/admin-password-reset-token.js";
import { AdminSession } from "../models/admin-session.js";
import { ArticleAlertSent } from "../models/article-alert-sent.js";
import { Guest } from "../models/guest.js";
import { SubscriptionToken } from "../models/subscription-token.js";

/** Retain article alert records for 90 days for delivery tracking. */
const ARTICLE_ALERT_RETENTION_MS = 90 * 24 * 60 * 60_000;

export interface AuthCleanupResult {
  deletedSessions: number;
  deletedPasswordResetTokens: number;
  deletedGuests: number;
  deletedSubscriptionTokens: number;
  deletedArticleAlerts: number;
}

export async function cleanupExpiredAuthRecords(
  now = new Date(),
): Promise<AuthCleanupResult> {
  const sequelize = getSequelize();

  return sequelize.transaction(async (transaction) => {
    const deletedSessions = await AdminSession.destroy({
      where: {
        [Op.or]: [
          { expiresAt: { [Op.lte]: now } },
          { revokedAt: { [Op.ne]: null } },
        ],
      },
      transaction,
    });

    const deletedPasswordResetTokens =
      await AdminPasswordResetToken.destroy({
        where: {
          [Op.or]: [
            { expiresAt: { [Op.lte]: now } },
            { usedAt: { [Op.ne]: null } },
          ],
        },
        transaction,
      });

    const deletedGuests = await Guest.destroy({
      where: { expiresAt: { [Op.lte]: now } },
      transaction,
    });

    const deletedSubscriptionTokens = await SubscriptionToken.destroy({
      where: {
        [Op.or]: [
          { expiresAt: { [Op.lte]: now } },
          { usedAt: { [Op.ne]: null } },
        ],
      },
      transaction,
    });

    const retentionCutoff = new Date(
      now.getTime() - ARTICLE_ALERT_RETENTION_MS,
    );
    const deletedArticleAlerts = await ArticleAlertSent.destroy({
      where: { createdAt: { [Op.lte]: retentionCutoff } },
      transaction,
    });

    return {
      deletedSessions,
      deletedPasswordResetTokens,
      deletedGuests,
      deletedSubscriptionTokens,
      deletedArticleAlerts,
    };
  });
}
