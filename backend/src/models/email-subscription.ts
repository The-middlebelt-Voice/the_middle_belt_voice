import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { Category } from "./category.js";

export type SubscriptionStatus = "pending" | "active" | "unsubscribed";

export class EmailSubscription extends Model<
  InferAttributes<EmailSubscription>,
  InferCreationAttributes<EmailSubscription>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare status: CreationOptional<SubscriptionStatus>;
  declare consentAt: Date;
  declare verifiedAt: CreationOptional<Date | null>;
  declare unsubscribedAt: CreationOptional<Date | null>;
  declare source: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare categories?: Category[];
}

EmailSubscription.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
    },
    consentAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    verifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    unsubscribedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    source: {
      type: DataTypes.STRING(80),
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
  },
  {
    sequelize: getSequelize(),
    tableName: "email_subscriptions",
    modelName: "EmailSubscription",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_email_subscriptions_status_created_at",
        fields: ["status", "created_at"],
      },
    ],
  },
);

EmailSubscription.addHook("beforeValidate", (subscription: EmailSubscription) => {
  subscription.email = subscription.email.trim().toLowerCase();
});
