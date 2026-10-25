import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";

export class AdminSession extends Model<
  InferAttributes<AdminSession>,
  InferCreationAttributes<AdminSession>
> {
  declare id: CreationOptional<string>;
  declare adminUserId: string;
  declare tokenHash: string;
  declare csrfTokenHash: string;
  declare expiresAt: Date;
  declare revokedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare adminUser?: AdminUser;
}

AdminSession.init(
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
    csrfTokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    revokedAt: {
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
    tableName: "admin_sessions",
    modelName: "AdminSession",
    underscored: true,
    timestamps: true,
    indexes: [
      { name: "idx_admin_sessions_admin_user_id", fields: ["admin_user_id"] },
      { name: "idx_admin_sessions_expires_at", fields: ["expires_at"] },
    ],
  },
);
