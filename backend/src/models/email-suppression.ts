import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export type SuppressionReason = "unsubscribe" | "bounce" | "complaint" | "admin";

export class EmailSuppression extends Model<
  InferAttributes<EmailSuppression>,
  InferCreationAttributes<EmailSuppression>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare reason: SuppressionReason;
  declare source: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

EmailSuppression.init(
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
    reason: {
      type: DataTypes.STRING(20),
      allowNull: false,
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
    tableName: "email_suppressions",
    modelName: "EmailSuppression",
    underscored: true,
    timestamps: true,
    indexes: [{ name: "idx_email_suppressions_reason", fields: ["reason"] }],
  },
);

EmailSuppression.addHook("beforeValidate", (suppression: EmailSuppression) => {
  suppression.email = suppression.email.trim().toLowerCase();
});
