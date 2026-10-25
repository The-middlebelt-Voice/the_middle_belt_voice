import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
  idPrimaryKey,
  softDeleteColumn,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("magazine_editions", {
    id: { ...idPrimaryKey },
    title: {
      type: DataTypes.STRING(300),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    edition_number: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "draft",
    },
    cover_media_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "media_assets", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    file_media_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "media_assets", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    download_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    published_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    created_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    ...timestampColumns,
    ...softDeleteColumn,
  });

  await addIndex(queryInterface, "magazine_editions", ["status", "published_at"], {
    name: "idx_magazine_editions_status_published_at",
  });
  await addIndex(queryInterface, "magazine_editions", ["cover_media_id"], {
    name: "idx_magazine_editions_cover_media_id",
  });
  await addIndex(queryInterface, "magazine_editions", ["file_media_id"], {
    name: "idx_magazine_editions_file_media_id",
  });
  await addIndex(queryInterface, "magazine_editions", ["created_by_id"], {
    name: "idx_magazine_editions_created_by_id",
  });
  await addCheckConstraint(
    queryInterface,
    "magazine_editions",
    "chk_magazine_editions_status",
    `"status" IN ('draft', 'published', 'archived')`,
  );
  await addCheckConstraint(
    queryInterface,
    "magazine_editions",
    "chk_magazine_editions_published_at",
    `"status" <> 'published' OR ("published_at" IS NOT NULL AND "file_media_id" IS NOT NULL)`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.getQueryInterface().dropTable("magazine_editions");
};
