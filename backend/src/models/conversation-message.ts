import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";

export type MessageSenderType = "guest" | "admin";

export class ConversationMessage extends Model<
  InferAttributes<ConversationMessage>,
  InferCreationAttributes<ConversationMessage>
> {
  declare id: CreationOptional<string>;
  declare conversationId: string;
  declare senderType: MessageSenderType;
  declare senderAdminId: CreationOptional<string | null>;
  declare body: string;
  declare readByAdminAt: CreationOptional<Date | null>;
  declare readByGuestAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare senderAdmin?: AdminUser | null;
}

ConversationMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    conversationId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    senderType: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    senderAdminId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    readByAdminAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    readByGuestAt: {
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
    tableName: "conversation_messages",
    modelName: "ConversationMessage",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "idx_conversation_messages_conversation_created_at",
        fields: ["conversation_id", "created_at"],
      },
      {
        name: "idx_conversation_messages_sender_admin_id",
        fields: ["sender_admin_id"],
      },
    ],
  },
);
