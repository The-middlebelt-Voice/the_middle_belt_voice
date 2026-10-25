import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addIndex,
  idPrimaryKey,
  timestampColumns,
} from "../migration-helpers.js";

const roleIds = {
  administrator: "00000000-0000-4000-8000-000000000001",
  editor: "00000000-0000-4000-8000-000000000002",
  moderator: "00000000-0000-4000-8000-000000000003",
};

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("roles", {
    id: { ...idPrimaryKey },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("admin_users", {
    id: { ...idPrimaryKey },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    display_name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    role_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "roles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    last_login_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
  });

  await addIndex(queryInterface, "admin_users", ["role_id"], {
    name: "idx_admin_users_role_id",
  });

  await queryInterface.bulkInsert("roles", [
    {
      id: roleIds.administrator,
      name: "administrator",
      description: "Full access to platform administration",
    },
    {
      id: roleIds.editor,
      name: "editor",
      description: "Creates and manages editorial and magazine content",
    },
    {
      id: roleIds.moderator,
      name: "moderator",
      description: "Moderates reader comments and conversations",
    },
  ]);
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("admin_users");
  await queryInterface.dropTable("roles");
};
