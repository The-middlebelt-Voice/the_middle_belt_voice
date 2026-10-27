import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export type MediaKind = "image" | "document" | "other";
export type MediaVisibility = "public" | "private";

export class MediaAsset extends Model<
  InferAttributes<MediaAsset>,
  InferCreationAttributes<MediaAsset>
> {
  declare id: CreationOptional<string>;
  declare storageProvider: string;
  declare bucket: CreationOptional<string | null>;
  declare objectKey: string;
  declare originalName: string;
  declare mimeType: string;
  declare byteSize: string;
  declare checksumSha256: CreationOptional<string | null>;
  declare kind: MediaKind;
  declare visibility: CreationOptional<MediaVisibility>;
  declare width: CreationOptional<number | null>;
  declare height: CreationOptional<number | null>;
  declare uploadedById: CreationOptional<string | null>;
  /** Stable public URL for publicly-accessible assets; null for private ones. */
  declare publicUrl: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MediaAsset.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    storageProvider: {
      type: DataTypes.STRING(40),
      allowNull: false,
    },
    bucket: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    objectKey: {
      type: DataTypes.STRING(512),
      allowNull: false,
    },
    originalName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    mimeType: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    byteSize: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    checksumSha256: {
      type: DataTypes.CHAR(64),
      allowNull: true,
    },
    kind: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    visibility: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "private",
    },
    width: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    height: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    uploadedById: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    publicUrl: {
      type: DataTypes.TEXT,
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
    tableName: "media_assets",
    modelName: "MediaAsset",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "uq_media_assets_storage_location",
        unique: true,
        fields: ["storage_provider", "object_key"],
      },
      { name: "idx_media_assets_uploaded_by_id", fields: ["uploaded_by_id"] },
    ],
  },
);
