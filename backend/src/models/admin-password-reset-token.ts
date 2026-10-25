import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";

export class AdminPasswordResetToken extends Model<
  InferAttributes<AdminPasswordResetToken>,
  InferCreationAttributes<AdminPasswordResetToken>
> {
  declare id: CreationOptional<string>;
  declare adminUserId: string;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare usedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare adminUser?: AdminUser;
}

AdminPasswordResetToken.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    adminUserId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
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
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "admin_password_reset_tokens",
    modelName: "AdminPasswordResetToken",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_admin_password_reset_tokens_admin_user_id",
        fields: ["admin_user_id"],
      },
      {
        name: "idx_admin_password_reset_tokens_expires_at",
        fields: ["expires_at"],
      },
    ],
  },
);
