import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";
import type { Category } from "./category.js";
import type { MediaAsset } from "./media-asset.js";
import type { Tag } from "./tag.js";

export type ArticleStatus =
  | "draft"
  | "review"
  | "scheduled"
  | "published"
  | "archived";

export type ArticleFormat =
  | "news"
  | "feature"
  | "opinion"
  | "analysis"
  | "interview"
  | "sponsored";

export class Article extends Model<
  InferAttributes<Article>,
  InferCreationAttributes<Article>
> {
  declare id: CreationOptional<string>;
  declare title: string;
  declare slug: string;
  declare excerpt: CreationOptional<string | null>;
  declare body: string;
  declare status: CreationOptional<ArticleStatus>;
  declare format: CreationOptional<ArticleFormat>;
  declare categoryId: string;
  declare authorId: CreationOptional<string | null>;
  declare byline: CreationOptional<string | null>;
  declare featuredMediaId: CreationOptional<string | null>;
  declare editorialNotes: CreationOptional<string | null>;
  declare sourceReferences: CreationOptional<unknown[]>;
  declare seoTitle: CreationOptional<string | null>;
  declare seoDescription: CreationOptional<string | null>;
  declare canonicalUrl: CreationOptional<string | null>;
  declare publishedAt: CreationOptional<Date | null>;
  declare scheduledFor: CreationOptional<Date | null>;
  declare archivedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
  declare category?: Category;
  declare author?: AdminUser | null;
  declare featuredMedia?: MediaAsset | null;
  declare tags?: Tag[];
}

Article.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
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
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    byline: {
      type: DataTypes.STRING(160),
      allowNull: true,
    },
    featuredMediaId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    editorialNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    sourceReferences: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    seoTitle: {
      type: DataTypes.STRING(70),
      allowNull: true,
    },
    seoDescription: {
      type: DataTypes.STRING(180),
      allowNull: true,
    },
    canonicalUrl: {
      type: DataTypes.STRING(2048),
      allowNull: true,
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    scheduledFor: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    archivedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "articles",
    modelName: "Article",
    underscored: true,
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        name: "idx_articles_status_published_at",
        fields: ["status", "published_at"],
      },
      { name: "idx_articles_category_id", fields: ["category_id"] },
      { name: "idx_articles_author_id", fields: ["author_id"] },
      {
        name: "idx_articles_featured_media_id",
        fields: ["featured_media_id"],
      },
      { name: "idx_articles_format", fields: ["format"] },
    ],
  },
);

// Associations for content views
import { ContentView } from "./content-view.js";
Article.hasMany(ContentView, {
  foreignKey: "articleId",
  as: "views",
  onDelete: "CASCADE",
});
ContentView.belongsTo(Article, {
  foreignKey: "articleId",
  as: "article",
});

// Associations for content shares
import { ContentShare } from "./content-share.js";
Article.hasMany(ContentShare, {
  foreignKey: "articleId",
  as: "shares",
  onDelete: "CASCADE",
});
ContentShare.belongsTo(Article, {
  foreignKey: "articleId",
  as: "article",
});
