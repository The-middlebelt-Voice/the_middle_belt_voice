import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";
import type { ConversationMessage } from "./conversation-message.js";

export type ConversationStatus = "open" | "awaiting_response" | "closed";

export class GuestConversation extends Model<
  InferAttributes<GuestConversation>,
  InferCreationAttributes<GuestConversation>
> {
  declare id: CreationOptional<string>;
  declare accessTokenHash: string;
  declare subject: string;
  declare contactName: string;
  declare contactEmail: string;
  declare status: CreationOptional<ConversationStatus>;
  declare assignedToId: CreationOptional<string | null>;
  declare lastMessageAt: CreationOptional<Date | null>;
  declare tokenExpiresAt: Date;
  declare tokenRevokedAt: CreationOptional<Date | null>;
  declare closedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare messages?: ConversationMessage[];
  declare assignedTo?: AdminUser | null;
}

GuestConversation.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    accessTokenHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    subject: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    contactName: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    contactEmail: {
      type: DataTypes.STRING(320),
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: "open",
    },
    assignedToId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    lastMessageAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    tokenExpiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    tokenRevokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    closedAt: {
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
    tableName: "guest_conversations",
    modelName: "GuestConversation",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_guest_conversations_status_last_message_at",
        fields: ["status", "last_message_at"],
      },
      {
        name: "idx_guest_conversations_contact_email",
        fields: ["contact_email"],
      },
      {
        name: "idx_guest_conversations_assigned_to_id",
        fields: ["assigned_to_id"],
      },
    ],
  },
);

GuestConversation.addHook("beforeValidate", (conversation: GuestConversation) => {
  conversation.contactEmail = conversation.contactEmail.trim().toLowerCase();
});
