import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";
import type { Category } from "./category.js";
import type { MediaAsset } from "./media-asset.js";

export type MagazineStatus = "draft" | "published" | "archived";

export class MagazineEdition extends Model<
  InferAttributes<MagazineEdition>,
  InferCreationAttributes<MagazineEdition>
> {
  declare id: CreationOptional<string>;
  declare title: string;
  declare slug: string;
  declare editionNumber: CreationOptional<string | null>;
  declare description: CreationOptional<string | null>;
  declare status: CreationOptional<MagazineStatus>;
  declare categoryId: CreationOptional<string | null>;
  declare coverMediaId: CreationOptional<string | null>;
  declare fileMediaId: CreationOptional<string | null>;
  declare downloadEnabled: CreationOptional<boolean>;
  declare publishedAt: CreationOptional<Date | null>;
  declare createdById: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
  declare category?: Category | null;
  declare coverMedia?: MediaAsset | null;
  declare fileMedia?: MediaAsset | null;
  declare createdBy?: AdminUser | null;
}

MagazineEdition.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    title: {
      type: DataTypes.STRING(300),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
    },
    editionNumber: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "draft",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    coverMediaId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    fileMediaId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    downloadEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdById: {
      type: DataTypes.UUID,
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
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize: getSequelize(),
    tableName: "magazine_editions",
    modelName: "MagazineEdition",
    underscored: true,
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        name: "idx_magazine_editions_status_published_at",
        fields: ["status", "published_at"],
      },
      {
        name: "idx_magazine_editions_cover_media_id",
        fields: ["cover_media_id"],
      },
      {
        name: "idx_magazine_editions_file_media_id",
        fields: ["file_media_id"],
      },
      {
        name: "idx_magazine_editions_created_by_id",
        fields: ["created_by_id"],
      },
    ],
  },
);

// Associations for content views
import { ContentView } from "./content-view.js";
MagazineEdition.hasMany(ContentView, {
  foreignKey: "magazineId",
  as: "views",
  onDelete: "CASCADE",
});
ContentView.belongsTo(MagazineEdition, {
  foreignKey: "magazineId",
  as: "magazine",
});

// Associations for content shares
import { ContentShare } from "./content-share.js";
MagazineEdition.hasMany(ContentShare, {
  foreignKey: "magazineId",
  as: "shares",
  onDelete: "CASCADE",
});
ContentShare.belongsTo(MagazineEdition, {
  foreignKey: "magazineId",
  as: "magazine",
});
