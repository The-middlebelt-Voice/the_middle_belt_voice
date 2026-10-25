import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addIndex,
  emptyJsonObject,
  idPrimaryKey,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("notifications", {
    id: { ...idPrimaryKey },
    recipient_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    type: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: emptyJsonObject,
    },
    entity_type: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    entity_id: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    dedupe_key: {
      type: DataTypes.STRING(160),
      allowNull: true,
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "notifications",
    ["recipient_id", "dedupe_key"],
    { name: "uq_notifications_recipient_dedupe", unique: true },
  );
  await addIndex(
    queryInterface,
    "notifications",
    ["recipient_id", "read_at", "created_at"],
    { name: "idx_notifications_recipient_read_created" },
  );
  await addIndex(queryInterface, "notifications", ["entity_type", "entity_id"], {
    name: "idx_notifications_entity",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().dropTable("notifications");
};
