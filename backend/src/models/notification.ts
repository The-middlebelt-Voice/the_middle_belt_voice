import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export class Notification extends Model<
  InferAttributes<Notification>,
  InferCreationAttributes<Notification>
> {
  declare id: CreationOptional<string>;
  declare recipientId: string;
  declare type: string;
  declare title: string;
  declare body: string;
  declare data: CreationOptional<Record<string, unknown>>;
  declare entityType: CreationOptional<string | null>;
  declare entityId: CreationOptional<string | null>;
  declare dedupeKey: CreationOptional<string | null>;
  declare readAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Notification.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    recipientId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    entityType: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    entityId: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    dedupeKey: {
      type: DataTypes.STRING(160),
      allowNull: true,
    },
    readAt: {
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
    tableName: "notifications",
    modelName: "Notification",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "uq_notifications_recipient_dedupe",
        unique: true,
        fields: ["recipient_id", "dedupe_key"],
      },
      {
        name: "idx_notifications_recipient_read_created",
        fields: ["recipient_id", "read_at", "created_at"],
      },
      {
        name: "idx_notifications_entity",
        fields: ["entity_type", "entity_id"],
      },
    ],
  },
);
