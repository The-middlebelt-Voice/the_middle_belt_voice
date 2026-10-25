import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export class SubscriptionCategory extends Model<
  InferAttributes<SubscriptionCategory>,
  InferCreationAttributes<SubscriptionCategory>
> {
  declare subscriptionId: string;
  declare categoryId: string;
  declare readonly createdAt: CreationOptional<Date>;
}

SubscriptionCategory.init(
  {
    subscriptionId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    categoryId: {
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
    tableName: "subscription_categories",
    modelName: "SubscriptionCategory",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "idx_subscription_categories_category_id",
        fields: ["category_id"],
      },
    ],
  },
);
