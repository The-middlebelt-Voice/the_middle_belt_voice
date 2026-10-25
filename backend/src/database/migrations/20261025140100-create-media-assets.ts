import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
  idPrimaryKey,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("media_assets", {
    id: { ...idPrimaryKey },
    storage_provider: {
      type: DataTypes.STRING(40),
      allowNull: false,
    },
    bucket: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    object_key: {
      type: DataTypes.STRING(512),
      allowNull: false,
    },
    original_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    mime_type: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    byte_size: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    checksum_sha256: {
      type: DataTypes.CHAR(64),
      allowNull: true,
    },
    kind: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    visibility: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "private",
    },
    width: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    height: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    uploaded_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    ...timestampColumns,
  });

  await addIndex(
    queryInterface,
    "media_assets",
    ["storage_provider", "object_key"],
    { name: "uq_media_assets_storage_location", unique: true },
  );
  await addIndex(queryInterface, "media_assets", ["uploaded_by_id"], {
    name: "idx_media_assets_uploaded_by_id",
  });
  await addCheckConstraint(
    queryInterface,
    "media_assets",
    "chk_media_assets_kind",
    `"kind" IN ('image', 'document', 'other')`,
  );
  await addCheckConstraint(
    queryInterface,
    "media_assets",
    "chk_media_assets_visibility",
    `"visibility" IN ('public', 'private')`,
  );
  await addCheckConstraint(
    queryInterface,
    "media_assets",
    "chk_media_assets_byte_size",
    `"byte_size" > 0`,
  );
  await addCheckConstraint(
    queryInterface,
    "media_assets",
    "chk_media_assets_dimensions",
    `("width" IS NULL OR "width" > 0) AND ("height" IS NULL OR "height" > 0)`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().dropTable("media_assets");
};
