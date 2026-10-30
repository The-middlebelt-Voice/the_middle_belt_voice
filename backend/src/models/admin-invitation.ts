import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";

export class AdminInvitation extends Model<
  InferAttributes<AdminInvitation>,
  InferCreationAttributes<AdminInvitation>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare tokenHash: string;
  declare invitedById: string;
  declare expiresAt: Date;
  declare acceptedAt: CreationOptional<Date | null>;
  declare revokedAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare invitedBy?: AdminUser;
}

AdminInvitation.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
    },
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    invitedById: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    acceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
    tableName: "admin_invitations",
    modelName: "AdminInvitation",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "uq_admin_invitations_pending_email",
        unique: true,
        fields: ["email"],
        where: { accepted_at: null, revoked_at: null },
      },
      {
        name: "idx_admin_invitations_expires_at",
        fields: ["expires_at"],
      },
      {
        name: "idx_admin_invitations_invited_by_id",
        fields: ["invited_by_id"],
      },
    ],
  },
);

AdminInvitation.addHook("beforeValidate", (invitation: AdminInvitation) => {
  invitation.email = invitation.email.trim().toLowerCase();
});
