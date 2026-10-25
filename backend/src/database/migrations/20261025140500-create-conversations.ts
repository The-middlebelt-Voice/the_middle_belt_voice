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

  await queryInterface.createTable("guest_conversations", {
    id: { ...idPrimaryKey },
    access_token_hash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    subject: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    contact_name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    contact_email: {
      type: DataTypes.STRING(320),
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: "open",
    },
    assigned_to_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    last_message_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    token_expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    token_revoked_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    closed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("conversation_messages", {
    id: { ...idPrimaryKey },
    conversation_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "guest_conversations", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    sender_type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    sender_admin_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    read_by_admin_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    read_by_guest_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    created_at: { ...createdAtColumn },
  });

  await addIndex(
    queryInterface,
    "guest_conversations",
    ["status", "last_message_at"],
    { name: "idx_guest_conversations_status_last_message_at" },
  );
  await addIndex(queryInterface, "guest_conversations", ["contact_email"], {
    name: "idx_guest_conversations_contact_email",
  });
  await addIndex(queryInterface, "guest_conversations", ["assigned_to_id"], {
    name: "idx_guest_conversations_assigned_to_id",
  });
  await addIndex(
    queryInterface,
    "conversation_messages",
    ["conversation_id", "created_at"],
    { name: "idx_conversation_messages_conversation_created_at" },
  );
  await addIndex(queryInterface, "conversation_messages", ["sender_admin_id"], {
    name: "idx_conversation_messages_sender_admin_id",
  });
  await addCheckConstraint(
    queryInterface,
    "guest_conversations",
    "chk_guest_conversations_status",
    `"status" IN ('open', 'awaiting_response', 'closed')`,
  );
  await addCheckConstraint(
    queryInterface,
    "guest_conversations",
    "chk_guest_conversations_token_hash",
    `"access_token_hash" ~ '^[a-f0-9]{64}$'`,
  );
  await addCheckConstraint(
    queryInterface,
    "guest_conversations",
    "chk_guest_conversations_contact_email",
    `char_length(trim("contact_email")) > 3 AND "contact_email" = lower(trim("contact_email"))`,
  );
  await addCheckConstraint(
    queryInterface,
    "conversation_messages",
    "chk_conversation_messages_sender_type",
    `"sender_type" IN ('guest', 'admin')`,
  );
  await addCheckConstraint(
    queryInterface,
    "conversation_messages",
    "chk_conversation_messages_body_length",
    `char_length(trim("body")) BETWEEN 1 AND 5000`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("conversation_messages");
  await queryInterface.dropTable("guest_conversations");
};
