import type { MigrationFunction } from "../migrator.js";

/**
 * New reader comments are published immediately. Existing rows are left
 * untouched, so comments submitted before this change keep their current
 * moderation state until an administrator explicitly hides or publishes them.
 */
export const up: MigrationFunction = async ({ context }) => {
  await context.sequelize.query(
    `ALTER TABLE "comments" ALTER COLUMN "status" SET DEFAULT 'approved'`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.query(
    `ALTER TABLE "comments" ALTER COLUMN "status" SET DEFAULT 'pending'`,
  );
};
