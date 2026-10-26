import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.addColumn("categories", "sort_order", {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  });

  await addCheckConstraint(
    queryInterface,
    "categories",
    "chk_categories_sort_order",
    `"sort_order" >= 0`,
  );
  await addIndex(
    queryInterface,
    "categories",
    ["is_active", "sort_order", "name"],
    { name: "idx_categories_active_sort_order" },
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.removeIndex(
    "categories",
    "idx_categories_active_sort_order",
  );
  await queryInterface.removeConstraint(
    "categories",
    "chk_categories_sort_order",
  );
  await queryInterface.removeColumn("categories", "sort_order");
};
