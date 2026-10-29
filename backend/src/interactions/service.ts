import "../models/index.js";
import {
  Op,
  UniqueConstraintError,
  type Includeable,
  type Transaction,
} from "sequelize";
import { recordAuditEvent } from "../auth/audit-service.js";
import { getPublicArticleBySlug } from "../content/article-service.js";
import { ApiError } from "../errors/api-error.js";
import { AdminUser } from "../models/admin-user.js";
import { Article } from "../models/article.js";
import { Comment, getCommentVisibility, type CommentStatus } from "../models/comment.js";
import { GuestLike } from "../models/guest-like.js";

const DUPLICATE_COMMENT_WINDOW_MS = 5 * 60_000;

const adminCommentIncludes: Includeable[] = [
  {
    model: Article,
    as: "article",
    required: true,
    attributes: ["id", "title", "slug", "status"],
  },
  {
    model: AdminUser,
    as: "moderatedBy",
    required: false,
    attributes: ["id", "displayName"],
  },
];

export interface PublicCommentPageQuery {
  page: number;
  limit: number;
}

export interface AdminCommentListQuery {
  status?: CommentStatus;
  limit: number;
  offset: number;
}

export interface ModerateCommentInput {
  status: Exclude<CommentStatus, "pending">;
  note?: string | null;
}

interface CommentWriteOptions {
  actorId: string;
  requestId?: string;
}

export interface CreateCommentInput {
  authorName: string;
  body: string;
}

export interface ArticleInteractions {
  articleId: string;
  likes: {
    count: number;
    liked: boolean;
  };
  comments: {
    items: ReturnType<typeof serializePublicComment>[];
    meta: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  };
}

function getCommentOrThrow(
  id: string,
  transaction?: Transaction,
  lock = false,
): Promise<Comment> {
  return Comment.findByPk(id, {
    transaction,
    ...(lock ? { lock: transaction?.LOCK.UPDATE } : {}),
  }).then((comment) => {
    if (!comment) {
      throw new ApiError(
        404,
        "COMMENT_NOT_FOUND",
        "The requested comment was not found.",
      );
    }

    return comment;
  });
}

export function serializePublicComment(comment: Comment) {
  return {
    id: comment.id,
    authorName: comment.authorName,
    body: comment.body,
    createdAt: comment.createdAt,
  };
}

export function serializeAdminComment(comment: Comment) {
  return {
    id: comment.id,
    article: comment.article
      ? {
          id: comment.article.id,
          title: comment.article.title,
          slug: comment.article.slug,
          status: comment.article.status,
        }
      : null,
    authorName: comment.authorName,
    body: comment.body,
    status: comment.status,
    visibility: getCommentVisibility(comment.status),
    moderatedAt: comment.moderatedAt,
    moderationNote: comment.moderationNote,
    moderatedBy: comment.moderatedBy
      ? {
          id: comment.moderatedBy.id,
          displayName: comment.moderatedBy.displayName,
        }
      : null,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

export async function getAdminComment(id: string): Promise<Comment> {
  const comment = await Comment.findByPk(id, {
    include: adminCommentIncludes,
  });

  if (!comment) {
    throw new ApiError(
      404,
      "COMMENT_NOT_FOUND",
      "The requested comment was not found.",
    );
  }

  return comment;
}

export async function getArticleInteractions(
  slug: string,
  guestId: string | null,
  query: PublicCommentPageQuery,
): Promise<ArticleInteractions> {
  const article = await getPublicArticleBySlug(slug);
  const offset = (query.page - 1) * query.limit;

  const [likeCount, liked, comments] = await Promise.all([
    GuestLike.count({ where: { articleId: article.id } }),
    guestId
      ? GuestLike.count({
          where: { articleId: article.id, guestId },
        }).then((count) => count > 0)
      : Promise.resolve(false),
    Comment.findAndCountAll({
      where: { articleId: article.id, status: "approved" },
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
      limit: query.limit,
      offset,
    }),
  ]);

  return {
    articleId: article.id,
    likes: {
      count: likeCount,
      liked,
    },
    comments: {
      items: comments.rows.map(serializePublicComment),
      meta: {
        page: query.page,
        pageSize: query.limit,
        total: comments.count,
        totalPages:
          comments.count === 0 ? 0 : Math.ceil(comments.count / query.limit),
      },
    },
  };
}

export async function getArticleLikes(
  article: Article,
  guestId: string | null,
): Promise<{ count: number; liked: boolean }> {
  const [count, liked] = await Promise.all([
    GuestLike.count({ where: { articleId: article.id } }),
    guestId
      ? GuestLike.count({
          where: { articleId: article.id, guestId },
        })
      : Promise.resolve(0),
  ]);

  return { count, liked: liked > 0 };
}

export async function likeArticle(
  article: Article,
  guestId: string,
): Promise<{ count: number; liked: boolean }> {
  try {
    await GuestLike.create({ articleId: article.id, guestId });
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) {
      throw error;
    }
  }

  const [count, liked] = await Promise.all([
    GuestLike.count({ where: { articleId: article.id } }),
    GuestLike.count({ where: { articleId: article.id, guestId } }),
  ]);

  return { count, liked: liked > 0 };
}

export async function unlikeArticle(
  article: Article,
  guestId: string,
): Promise<{ count: number; liked: boolean }> {
  await GuestLike.destroy({
    where: { articleId: article.id, guestId },
  });

  const count = await GuestLike.count({
    where: { articleId: article.id },
  });

  return { count, liked: false };
}

export async function createComment(
  article: Article,
  guestId: string,
  input: CreateCommentInput,
): Promise<Comment> {
  const duplicateWindowStart = new Date(
    Date.now() - DUPLICATE_COMMENT_WINDOW_MS,
  );

  const duplicate = await Comment.findOne({
    where: {
      articleId: article.id,
      guestId,
      body: input.body,
      createdAt: { [Op.gt]: duplicateWindowStart },
    },
  });

  if (duplicate) {
    throw new ApiError(
      409,
      "DUPLICATE_COMMENT",
      "This comment was already submitted. Please wait before posting it again.",
    );
  }

  return Comment.create({
    articleId: article.id,
    guestId,
    authorName: input.authorName,
    body: input.body,
    status: "approved",
    moderatedById: null,
    moderatedAt: null,
    moderationNote: null,
  });
}

export async function listAdminComments(
  query: AdminCommentListQuery,
): Promise<{ comments: Comment[]; total: number }> {
  const { rows, count } = await Comment.findAndCountAll({
    where: query.status ? { status: query.status } : undefined,
    include: adminCommentIncludes,
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: query.limit,
    offset: query.offset,
  });

  return { comments: rows, total: count };
}

export async function moderateComment(
  id: string,
  input: ModerateCommentInput,
  options: CommentWriteOptions,
): Promise<Comment> {
  await Comment.sequelize!.transaction(async (transaction) => {
    const comment = await getCommentOrThrow(id, transaction, true);
    const previousStatus = comment.status;
    const now = new Date();

    await comment.update(
      {
        status: input.status,
        moderatedById: options.actorId,
        moderatedAt: now,
        moderationNote: input.note ?? null,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: options.actorId,
      action: `comment.${input.status}`,
      entityType: "comment",
      entityId: comment.id,
      metadata: {
        articleId: comment.articleId,
        previousStatus,
        newStatus: input.status,
      },
      requestId: options.requestId,
      transaction,
    });
  });

  return getAdminComment(id);
}

export async function deleteComment(
  id: string,
  options: CommentWriteOptions,
): Promise<void> {
  await Comment.sequelize!.transaction(async (transaction) => {
    const comment = await getCommentOrThrow(id, transaction, true);

    await comment.destroy({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "comment.deleted",
      entityType: "comment",
      entityId: comment.id,
      metadata: {
        articleId: comment.articleId,
        previousStatus: comment.status,
      },
      requestId: options.requestId,
      transaction,
    });
  });
}
