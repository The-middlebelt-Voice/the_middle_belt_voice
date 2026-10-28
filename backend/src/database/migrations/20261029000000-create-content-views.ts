import type { QueryInterface } from "sequelize";
import { DataTypes } from "sequelize";

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable("content_views", {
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
    viewed_at: {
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

  await queryInterface.addIndex("content_views", ["article_id", "viewed_at"], {
    name: "idx_content_views_article_id_viewed_at",
  });
  await queryInterface.addIndex("content_views", ["magazine_id", "viewed_at"], {
    name: "idx_content_views_magazine_id_viewed_at",
  });
  await queryInterface.addIndex("content_views", ["content_type", "viewed_at"], {
    name: "idx_content_views_content_type_viewed_at",
  });
  await queryInterface.addIndex("content_views", ["visitor_key", "viewed_at"], {
    name: "idx_content_views_visitor_key_viewed_at",
  });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable("content_views");
}
