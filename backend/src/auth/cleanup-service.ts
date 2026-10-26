import { Op } from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import { AdminPasswordResetToken } from "../models/admin-password-reset-token.js";
import { AdminSession } from "../models/admin-session.js";
import { Guest } from "../models/guest.js";
import { SubscriptionToken } from "../models/subscription-token.js";

export interface AuthCleanupResult {
  deletedSessions: number;
  deletedPasswordResetTokens: number;
  deletedGuests: number;
  deletedSubscriptionTokens: number;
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

    return {
      deletedSessions,
      deletedPasswordResetTokens,
      deletedGuests,
      deletedSubscriptionTokens,
    };
  });
}
