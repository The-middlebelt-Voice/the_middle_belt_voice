import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import type { AdminUser } from "./admin-user.js";
import type { Article } from "./article.js";

export type CommentStatus = "pending" | "approved" | "rejected" | "spam";
export type CommentVisibility = "visible" | "hidden";

/**
 * Comments are publicly visible only while approved. Rejected and spam
 * comments are retained for moderation but hidden from readers.
 */
export function getCommentVisibility(
  status: CommentStatus,
): CommentVisibility {
  return status === "approved" ? "visible" : "hidden";
}

export class Comment extends Model<
  InferAttributes<Comment>,
  InferCreationAttributes<Comment>
> {
  declare id: CreationOptional<string>;
  declare articleId: string;
  declare guestId: CreationOptional<string | null>;
  declare authorName: string;
  declare body: string;
  declare status: CreationOptional<CommentStatus>;
  declare moderatedById: CreationOptional<string | null>;
  declare moderatedAt: CreationOptional<Date | null>;
  declare moderationNote: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare article?: Article;
  declare moderatedBy?: AdminUser | null;
}

Comment.init(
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
      allowNull: true,
    },
    authorName: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "approved",
    },
    moderatedById: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    moderatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    moderationNote: {
      type: DataTypes.STRING(500),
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
    tableName: "comments",
    modelName: "Comment",
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: "idx_comments_article_status_created_at",
        fields: ["article_id", "status", "created_at"],
      },
      { name: "idx_comments_guest_id", fields: ["guest_id"] },
      {
        name: "idx_comments_moderated_by_id",
        fields: ["moderated_by_id"],
      },
    ],
  },
);
