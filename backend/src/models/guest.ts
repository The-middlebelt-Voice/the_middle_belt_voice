import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export class Guest extends Model<
  InferAttributes<Guest>,
  InferCreationAttributes<Guest>
> {
  declare id: CreationOptional<string>;
  declare tokenHash: string;
  declare visitorHash: CreationOptional<string | null>;
  declare expiresAt: Date;
  declare lastSeenAt: CreationOptional<Date | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Guest.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    tokenHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    visitorHash: {
      type: DataTypes.CHAR(64),
      allowNull: true,
      unique: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    lastSeenAt: {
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
    tableName: "guests",
    modelName: "Guest",
    underscored: true,
    timestamps: true,
    indexes: [{ name: "idx_guests_expires_at", fields: ["expires_at"] }],
  },
);
