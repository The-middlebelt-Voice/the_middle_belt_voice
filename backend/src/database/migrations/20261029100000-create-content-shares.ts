import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("content_shares", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    content_type: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    article_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "articles",
        key: "id",
      },
      onDelete: "CASCADE",
    },
    magazine_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "magazine_editions",
        key: "id",
      },
      onDelete: "CASCADE",
    },
    platform: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    visitor_key: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    ip_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    referrer: {
      type: DataTypes.STRING(1024),
      allowNull: true,
    },
    shared_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  await queryInterface.addIndex("content_shares", ["article_id", "shared_at"], {
    name: "idx_content_shares_article_id_shared_at",
  });
  await queryInterface.addIndex("content_shares", ["magazine_id", "shared_at"], {
    name: "idx_content_shares_magazine_id_shared_at",
  });
  await queryInterface.addIndex("content_shares", ["content_type", "shared_at"], {
    name: "idx_content_shares_content_type_shared_at",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();
  await queryInterface.dropTable("content_shares");
};
