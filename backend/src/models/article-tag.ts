import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export class ArticleTag extends Model<
  InferAttributes<ArticleTag>,
  InferCreationAttributes<ArticleTag>
> {
  declare articleId: string;
  declare tagId: string;
  declare readonly createdAt: CreationOptional<Date>;
}

ArticleTag.init(
  {
    articleId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    tagId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "article_tags",
    modelName: "ArticleTag",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [{ name: "idx_article_tags_tag_id", fields: ["tag_id"] }],
  },
);
