import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export class GuestLike extends Model<
  InferAttributes<GuestLike>,
  InferCreationAttributes<GuestLike>
> {
  declare id: CreationOptional<string>;
  declare articleId: string;
  declare guestId: string;
  declare readonly createdAt: CreationOptional<Date>;
}

GuestLike.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    articleId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    guestId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "guest_likes",
    modelName: "GuestLike",
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        name: "uq_guest_likes_article_guest",
        unique: true,
        fields: ["article_id", "guest_id"],
      },
      { name: "idx_guest_likes_guest_id", fields: ["guest_id"] },
    ],
  },
);
