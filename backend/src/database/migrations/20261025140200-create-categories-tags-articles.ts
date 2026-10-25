import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import {
  addCheckConstraint,
  addIndex,
  createdAtColumn,
  emptyJsonArray,
  idPrimaryKey,
  softDeleteColumn,
  timestampColumns,
} from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.createTable("categories", {
    id: { ...idPrimaryKey },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(140),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("tags", {
    id: { ...idPrimaryKey },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    ...timestampColumns,
  });

  await queryInterface.createTable("articles", {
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
    excerpt: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "draft",
    },
    format: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "news",
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "categories", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    author_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "admin_users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    byline: {
      type: DataTypes.STRING(160),
      allowNull: true,
    },
    featured_media_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "media_assets", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    editorial_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    source_references: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: emptyJsonArray,
    },
    seo_title: {
      type: DataTypes.STRING(70),
      allowNull: true,
    },
    seo_description: {
      type: DataTypes.STRING(180),
      allowNull: true,
    },
    canonical_url: {
      type: DataTypes.STRING(2048),
      allowNull: true,
    },
    published_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    scheduled_for: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    archived_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ...timestampColumns,
    ...softDeleteColumn,
  });

  await queryInterface.createTable("article_tags", {
    article_id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      references: { model: "articles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    tag_id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      references: { model: "tags", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    created_at: { ...createdAtColumn },
  });

  await addIndex(queryInterface, "articles", ["status", "published_at"], {
    name: "idx_articles_status_published_at",
  });
  await addIndex(queryInterface, "articles", ["category_id"], {
    name: "idx_articles_category_id",
  });
  await addIndex(queryInterface, "articles", ["author_id"], {
    name: "idx_articles_author_id",
  });
  await addIndex(queryInterface, "articles", ["featured_media_id"], {
    name: "idx_articles_featured_media_id",
  });
  await addIndex(queryInterface, "articles", ["format"], {
    name: "idx_articles_format",
  });
  await addIndex(queryInterface, "article_tags", ["tag_id"], {
    name: "idx_article_tags_tag_id",
  });
  await addCheckConstraint(
    queryInterface,
    "articles",
    "chk_articles_status",
    `"status" IN ('draft', 'review', 'scheduled', 'published', 'archived')`,
  );
  await addCheckConstraint(
    queryInterface,
    "articles",
    "chk_articles_format",
    `"format" IN ('news', 'feature', 'opinion', 'analysis', 'interview', 'sponsored')`,
  );
  await addCheckConstraint(
    queryInterface,
    "articles",
    "chk_articles_published_at",
    `"status" <> 'published' OR "published_at" IS NOT NULL`,
  );
  await addCheckConstraint(
    queryInterface,
    "articles",
    "chk_articles_scheduled_for",
    `"status" <> 'scheduled' OR "scheduled_for" IS NOT NULL`,
  );
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.dropTable("article_tags");
  await queryInterface.dropTable("articles");
  await queryInterface.dropTable("tags");
  await queryInterface.dropTable("categories");
};
