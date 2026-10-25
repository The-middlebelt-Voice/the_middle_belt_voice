import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addIndex,
  createdAtColumn,
  emptyJsonObject,
  idPrimaryKey,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("audit_logs", {
    id: { ...idPrimaryKey },
    actor_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entity_type: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    entity_id: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: emptyJsonObject,
    },
    request_id: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    created_at: { ...createdAtColumn },
  });

  await addIndex(queryInterface, "audit_logs", ["actor_id", "created_at"], {
    name: "idx_audit_logs_actor_created_at",
  });
  await addIndex(queryInterface, "audit_logs", ["entity_type", "entity_id"], {
    name: "idx_audit_logs_entity",
  });
  await addIndex(queryInterface, "audit_logs", ["created_at"], {
    name: "idx_audit_logs_created_at",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().dropTable("audit_logs");
};
