import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { Article } from "./article.js";
import type { EmailSubscription } from "./email-subscription.js";

export class ArticleAlertSent extends Model<
  InferAttributes<ArticleAlertSent>,
  InferCreationAttributes<ArticleAlertSent>
> {
  declare id: CreationOptional<string>;
  declare articleId: string;
  declare subscriptionId: string;
  declare providerMessageId: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  // Associations populated when included.
  declare article?: Article | null;
  declare subscription?: EmailSubscription | null;
}

ArticleAlertSent.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    articleId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    subscriptionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    providerMessageId: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "article_alerts_sent",
    modelName: "ArticleAlertSent",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "uq_article_alerts_sent_article_subscription",
        unique: true,
        fields: ["article_id", "subscription_id"],
      },
      {
        name: "idx_article_alerts_sent_subscription_id",
        fields: ["subscription_id"],
      },
      {
        name: "idx_article_alerts_sent_created_at",
        fields: ["created_at"],
      },
    ],
  },
);
