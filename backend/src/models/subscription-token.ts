import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { EmailSubscription } from "./email-subscription.js";

export type SubscriptionTokenPurpose =
  | "verify_email"
  | "manage_preferences"
  | "unsubscribe";

export class SubscriptionToken extends Model<
  InferAttributes<SubscriptionToken>,
  InferCreationAttributes<SubscriptionToken>
> {
  declare id: CreationOptional<string>;
  declare subscriptionId: string;
  declare tokenHash: string;
  declare purpose: SubscriptionTokenPurpose;
  declare expiresAt: Date;
  declare usedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  // Association populated when included in a query.
  declare subscription?: EmailSubscription | null;
}

SubscriptionToken.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    subscriptionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    tokenHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    purpose: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    usedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "subscription_tokens",
    modelName: "SubscriptionToken",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "idx_subscription_tokens_subscription_purpose",
        fields: ["subscription_id", "purpose"],
      },
      {
        name: "idx_subscription_tokens_expires_at",
        fields: ["expires_at"],
      },
    ],
  },
);
