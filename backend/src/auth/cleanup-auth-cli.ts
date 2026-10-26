import { closeDatabase } from "../database/sequelize.js";
import { cleanupExpiredAuthRecords } from "./cleanup-service.js";

async function main(): Promise<void> {
  const result = await cleanupExpiredAuthRecords();

  console.info(
    `Removed ${result.deletedSessions} expired or revoked administrator session(s).`,
  );
  console.info(
    `Removed ${result.deletedPasswordResetTokens} expired or used password reset token(s).`,
  );
  console.info(
    `Removed ${result.deletedGuests} expired anonymous reader identit${result.deletedGuests === 1 ? "y" : "ies"}.`,
  );
  console.info(
    `Removed ${result.deletedSubscriptionTokens} expired or used subscription token(s).`,
  );
  console.info(
    `Removed ${result.deletedArticleAlerts} article alert record(s) older than 90 days.`,
  );
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`Authentication cleanup failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
