import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";

export class AuditLog extends Model<
  InferAttributes<AuditLog>,
  InferCreationAttributes<AuditLog>
> {
  declare id: CreationOptional<string>;
  declare actorId: CreationOptional<string | null>;
  declare action: string;
  declare entityType: string;
  declare entityId: CreationOptional<string | null>;
  declare metadata: CreationOptional<Record<string, unknown>>;
  declare requestId: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare actor?: AdminUser | null;
}

AuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    actorId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entityType: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    entityId: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    requestId: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "audit_logs",
    modelName: "AuditLog",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "idx_audit_logs_actor_created_at",
        fields: ["actor_id", "created_at"],
      },
      { name: "idx_audit_logs_entity", fields: ["entity_type", "entity_id"] },
      { name: "idx_audit_logs_created_at", fields: ["created_at"] },
    ],
  },
);
