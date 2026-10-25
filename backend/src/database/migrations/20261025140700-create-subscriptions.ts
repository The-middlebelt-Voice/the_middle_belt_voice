import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
  createdAtColumn,
  idPrimaryKey,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("email_subscriptions", {
    id: { ...idPrimaryKey },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
    },
    consent_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    verified_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    unsubscribed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    source: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("subscription_categories", {
    subscription_id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      references: { model: "email_subscriptions", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      references: { model: "categories", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    created_at: { ...createdAtColumn },
  });

  await queryInterface.createTable("subscription_tokens", {
    id: { ...idPrimaryKey },
    subscription_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "email_subscriptions", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    token_hash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    purpose: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    used_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    created_at: { ...createdAtColumn },
  });

  await queryInterface.createTable("email_suppressions", {
    id: { ...idPrimaryKey },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    reason: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    source: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "email_subscriptions",
    ["status", "created_at"],
    { name: "idx_email_subscriptions_status_created_at" },
  );
  await addIndex(queryInterface, "subscription_categories", ["category_id"], {
    name: "idx_subscription_categories_category_id",
  });
  await addIndex(
    queryInterface,
    "subscription_tokens",
    ["subscription_id", "purpose"],
    { name: "idx_subscription_tokens_subscription_purpose" },
  );
  await addIndex(queryInterface, "subscription_tokens", ["expires_at"], {
    name: "idx_subscription_tokens_expires_at",
  });
  await addIndex(queryInterface, "email_suppressions", ["reason"], {
    name: "idx_email_suppressions_reason",
  });
  await addCheckConstraint(
    queryInterface,
    "email_subscriptions",
    "chk_email_subscriptions_status",
    `"status" IN ('pending', 'active', 'unsubscribed')`,
  );
  await addCheckConstraint(
    queryInterface,
    "email_subscriptions",
    "chk_email_subscriptions_email",
    `char_length(trim("email")) > 3 AND "email" = lower(trim("email"))`,
  );
  await addCheckConstraint(
    queryInterface,
    "email_subscriptions",
    "chk_email_subscriptions_status_timestamps",
    `("status" <> 'active' OR ("verified_at" IS NOT NULL AND "unsubscribed_at" IS NULL)) AND ("status" <> 'unsubscribed' OR "unsubscribed_at" IS NOT NULL)`,
  );
  await addCheckConstraint(
    queryInterface,
    "subscription_tokens",
    "chk_subscription_tokens_purpose",
    `"purpose" IN ('verify_email', 'manage_preferences', 'unsubscribe')`,
  );
  await addCheckConstraint(
    queryInterface,
    "subscription_tokens",
    "chk_subscription_tokens_hash",
    `"token_hash" ~ '^[a-f0-9]{64}$'`,
  );
  await addCheckConstraint(
    queryInterface,
    "email_suppressions",
    "chk_email_suppressions_reason",
    `"reason" IN ('unsubscribe', 'bounce', 'complaint', 'admin')`,
  );
  await addCheckConstraint(
    queryInterface,
    "email_suppressions",
    "chk_email_suppressions_email",
    `char_length(trim("email")) > 3 AND "email" = lower(trim("email"))`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("subscription_tokens");
  await queryInterface.dropTable("subscription_categories");
  await queryInterface.dropTable("email_subscriptions");
  await queryInterface.dropTable("email_suppressions");
};
