import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.addColumn("media_assets", "public_url", {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  });
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().removeColumn(
    "media_assets",
    "public_url",
  );
};
