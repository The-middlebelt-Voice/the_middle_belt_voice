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

  await queryInterface.createTable("guests", {
    id: { ...idPrimaryKey },
    token_hash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    last_seen_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("guest_likes", {
    id: { ...idPrimaryKey },
    article_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "articles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    guest_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "guests", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    created_at: { ...createdAtColumn },
  });

  await queryInterface.createTable("comments", {
    id: { ...idPrimaryKey },
    article_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "articles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    guest_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "guests", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    author_name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
    },
    moderated_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    moderated_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    moderation_note: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "guest_likes",
    ["article_id", "guest_id"],
    { name: "uq_guest_likes_article_guest", unique: true },
  );
  await addIndex(queryInterface, "guest_likes", ["guest_id"], {
    name: "idx_guest_likes_guest_id",
  });
  await addIndex(
    queryInterface,
    "comments",
    ["article_id", "status", "created_at"],
    { name: "idx_comments_article_status_created_at" },
  );
  await addIndex(queryInterface, "comments", ["guest_id"], {
    name: "idx_comments_guest_id",
  });
  await addIndex(queryInterface, "comments", ["moderated_by_id"], {
    name: "idx_comments_moderated_by_id",
  });
  await addIndex(queryInterface, "guests", ["expires_at"], {
    name: "idx_guests_expires_at",
  });
  await addCheckConstraint(
    queryInterface,
    "comments",
    "chk_comments_status",
    `"status" IN ('pending', 'approved', 'rejected', 'spam')`,
  );
  await addCheckConstraint(
    queryInterface,
    "comments",
    "chk_comments_body_length",
    `char_length(trim("body")) BETWEEN 1 AND 5000`,
  );
  await addCheckConstraint(
    queryInterface,
    "comments",
    "chk_comments_author_name",
    `char_length(trim("author_name")) BETWEEN 1 AND 120`,
  );
  await addCheckConstraint(
    queryInterface,
    "guests",
    "chk_guests_token_hash",
    `"token_hash" ~ '^[a-f0-9]{64}$'`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("comments");
  await queryInterface.dropTable("guest_likes");
  await queryInterface.dropTable("guests");
};
