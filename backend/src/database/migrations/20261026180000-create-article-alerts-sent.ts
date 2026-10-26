import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
  createdAtColumn,
  idPrimaryKey,
} from "../migration-helpers.js";

/**
 * Creates the article_alerts_sent table which records every successfully
 * dispatched article-alert email, enabling deduplication so the same
 * article is never sent to the same subscriber more than once.
 */
export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("article_alerts_sent", {
    id: { ...idPrimaryKey },
    article_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "articles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    subscription_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "email_subscriptions", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    /**
     * Message ID returned by the email provider (e.g. SMTP Message-ID header
     * or provider delivery ID). Used for tracking and correlating webhooks.
     * Null when the message was dispatched in no-op / logging mode.
     */
    provider_message_id: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    /**
     * ISO-8601 timestamp when the dispatch attempt was made.
     * Recorded even when the provider later reports a bounce.
     */
    created_at: { ...createdAtColumn },
  });

  // Unique constraint prevents the same article being sent to the same
  // subscriber more than once, regardless of retries.
  await queryInterface.addConstraint("article_alerts_sent", {
    type: "unique",
    fields: ["article_id", "subscription_id"],
    name: "uq_article_alerts_sent_article_subscription",
  });

  await addIndex(
    queryInterface,
    "article_alerts_sent",
    ["subscription_id"],
    { name: "idx_article_alerts_sent_subscription_id" },
  );

  await addIndex(
    queryInterface,
    "article_alerts_sent",
    ["created_at"],
    { name: "idx_article_alerts_sent_created_at" },
  );

  await addCheckConstraint(
    queryInterface,
    "article_alerts_sent",
    "chk_article_alerts_sent_provider_message_id",
    `"provider_message_id" IS NULL OR char_length(trim("provider_message_id")) > 0`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();
  await queryInterface.dropTable("article_alerts_sent");
};
