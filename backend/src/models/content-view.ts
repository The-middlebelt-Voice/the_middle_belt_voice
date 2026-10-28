import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { Article } from "./article.js";
import type { MagazineEdition } from "./magazine-edition.js";

export type ContentType = "article" | "magazine";

export class ContentView extends Model<
  InferAttributes<ContentView>,
  InferCreationAttributes<ContentView>
> {
  declare id: CreationOptional<string>;
  declare contentType: ContentType;
  declare articleId: CreationOptional<string | null>;
  declare magazineId: CreationOptional<string | null>;
  declare visitorKey: CreationOptional<string | null>;
  declare ipHash: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare referrer: CreationOptional<string | null>;
  declare viewedAt: CreationOptional<Date>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare article?: Article | null;
  declare magazine?: MagazineEdition | null;
}

ContentView.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    contentType: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    articleId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    magazineId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    visitorKey: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    ipHash: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    referrer: {
      type: DataTypes.STRING(1024),
      allowNull: true,
    },
    viewedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "content_views",
    modelName: "ContentView",
    underscored: true,
    timestamps: true,
    indexes: [
      { name: "idx_content_views_article_id_viewed_at", fields: ["article_id", "viewed_at"] },
      { name: "idx_content_views_magazine_id_viewed_at", fields: ["magazine_id", "viewed_at"] },
      { name: "idx_content_views_content_type_viewed_at", fields: ["content_type", "viewed_at"] },
      { name: "idx_content_views_visitor_key_viewed_at", fields: ["visitor_key", "viewed_at"] },
    ],
  },
);
