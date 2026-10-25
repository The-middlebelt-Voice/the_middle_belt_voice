import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addIndex,
  idPrimaryKey,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("admin_sessions", {
    id: { ...idPrimaryKey },
    admin_user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    csrf_token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "admin_sessions",
    ["admin_user_id"],
    { name: "idx_admin_sessions_admin_user_id" },
  );
  await addIndex(queryInterface, "admin_sessions", ["expires_at"], {
    name: "idx_admin_sessions_expires_at",
  });

  await queryInterface.createTable("admin_password_reset_tokens", {
    id: { ...idPrimaryKey },
    admin_user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    used_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "admin_password_reset_tokens",
    ["admin_user_id"],
    { name: "idx_admin_password_reset_tokens_admin_user_id" },
  );
  await addIndex(
    queryInterface,
    "admin_password_reset_tokens",
    ["expires_at"],
    { name: "idx_admin_password_reset_tokens_expires_at" },
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("admin_password_reset_tokens");
  await queryInterface.dropTable("admin_sessions");
};
