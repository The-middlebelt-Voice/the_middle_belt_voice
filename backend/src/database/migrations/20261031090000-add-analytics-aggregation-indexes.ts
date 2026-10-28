import { addIndex } from "../migration-helpers.js";
import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await addIndex(queryInterface, "guest_likes", ["created_at"], {
    name: "idx_guest_likes_created_at",
  });
  await addIndex(queryInterface, "comments", ["status", "created_at"], {
    name: "idx_comments_status_created_at",
  });
  await addIndex(queryInterface, "email_subscriptions", ["unsubscribed_at"], {
    name: "idx_email_subscriptions_unsubscribed_at",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.removeIndex(
    "email_subscriptions",
    "idx_email_subscriptions_unsubscribed_at",
  );
  await queryInterface.removeIndex(
    "comments",
    "idx_comments_status_created_at",
  );
  await queryInterface.removeIndex("guest_likes", "idx_guest_likes_created_at");
};
