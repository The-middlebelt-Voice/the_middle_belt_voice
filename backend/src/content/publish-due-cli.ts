import { closeDatabase } from "../database/sequelize.js";
import { createEnvironmentContentRevalidator } from "./revalidation.js";
import { publishDueScheduledArticles } from "./scheduled-publication.js";

async function main(): Promise<void> {
  const result = await publishDueScheduledArticles({
    revalidator: createEnvironmentContentRevalidator(),
  });

  console.info(
    `Published ${result.publishedArticleIds.length} scheduled article(s).`,
  );

  if (result.skippedArticleIds.length > 0) {
    console.info(
      `Skipped ${result.skippedArticleIds.length} scheduled article(s) that are not ready.`,
    );
  }
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`Scheduled content publishing failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
