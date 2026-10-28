import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.addColumn("guests", "visitor_hash", {
    type: DataTypes.CHAR(64),
    allowNull: true,
    defaultValue: null,
  });

  await queryInterface.addIndex("guests", ["visitor_hash"], {
    name: "uq_guests_visitor_hash",
    unique: true,
  });

  await queryInterface.addIndex("content_shares", ["visitor_key", "shared_at"], {
    name: "idx_content_shares_visitor_key_shared_at",
  });
  await queryInterface.addIndex("content_views", ["viewed_at"], {
    name: "idx_content_views_viewed_at",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.removeIndex(
    "content_views",
    "idx_content_views_viewed_at",
  );
  await queryInterface.removeIndex(
    "content_shares",
    "idx_content_shares_visitor_key_shared_at",
  );
  await queryInterface.removeIndex("guests", "uq_guests_visitor_hash");
  await queryInterface.removeColumn("guests", "visitor_hash");
};
