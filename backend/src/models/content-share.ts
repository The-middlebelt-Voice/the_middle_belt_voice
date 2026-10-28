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

export type ContentShareType = "article" | "magazine";

export class ContentShare extends Model<
  InferAttributes<ContentShare>,
  InferCreationAttributes<ContentShare>
> {
  declare id: CreationOptional<string>;
  declare contentType: ContentShareType;
  declare articleId: CreationOptional<string | null>;
  declare magazineId: CreationOptional<string | null>;
  declare platform: CreationOptional<string | null>;
  declare visitorKey: CreationOptional<string | null>;
  declare ipHash: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare referrer: CreationOptional<string | null>;
  declare sharedAt: CreationOptional<Date>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare article?: Article | null;
  declare magazine?: MagazineEdition | null;
}

ContentShare.init(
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
    platform: {
      type: DataTypes.STRING(50),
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
    sharedAt: {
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
    tableName: "content_shares",
    modelName: "ContentShare",
    underscored: true,
    timestamps: true,
    indexes: [
      { name: "idx_content_shares_article_id_shared_at", fields: ["article_id", "shared_at"] },
      { name: "idx_content_shares_magazine_id_shared_at", fields: ["magazine_id", "shared_at"] },
      { name: "idx_content_shares_content_type_shared_at", fields: ["content_type", "shared_at"] },
    ],
  },
);
