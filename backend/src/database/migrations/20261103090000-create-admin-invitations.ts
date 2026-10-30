import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import { addIndex, idPrimaryKey, timestampColumns } from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("admin_invitations", {
    id: { ...idPrimaryKey },
    email: { type: DataTypes.STRING(320), allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    invited_by_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    accepted_at: { type: DataTypes.DATE, allowNull: true },
    revoked_at: { type: DataTypes.DATE, allowNull: true },
    ...timestampColumns,
  });

  await queryInterface.sequelize.query(
    'CREATE UNIQUE INDEX "uq_admin_invitations_pending_email" ON "admin_invitations" ("email") WHERE "accepted_at" IS NULL AND "revoked_at" IS NULL',
  );
  await addIndex(queryInterface, "admin_invitations", ["expires_at"], {
    name: "idx_admin_invitations_expires_at",
  });
  await addIndex(queryInterface, "admin_invitations", ["invited_by_id"], {
    name: "idx_admin_invitations_invited_by_id",
  });
  await queryInterface.sequelize.query(
    'ALTER TABLE "admin_invitations" ADD CONSTRAINT "chk_admin_invitations_terminal_state" CHECK ("accepted_at" IS NULL OR "revoked_at" IS NULL)',
  );
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().dropTable("admin_invitations");
};
