import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  // Safe to run even if the column was already added by hand in production.
  const table = await queryInterface.describeTable("admin_users");
  if (table["profile_image_url"]) {
    return;
  }

  await queryInterface.addColumn("admin_users", "profile_image_url", {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  });
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize
    .getQueryInterface()
    .removeColumn("admin_users", "profile_image_url");
};