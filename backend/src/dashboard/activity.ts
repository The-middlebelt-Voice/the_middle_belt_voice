import { Op } from "sequelize";
import type { Permission } from "../auth/permissions.js";
import { AdminUser } from "../models/admin-user.js";
import { Article } from "../models/article.js";
import { AuditLog } from "../models/audit-log.js";
import { Comment } from "../models/comment.js";
import { MagazineEdition } from "../models/magazine-edition.js";

export type DashboardActivityCategory =
  | "content"
  | "comments"
  | "subscriptions"
  | "messages"
  | "administration";

export type DashboardActivityActorKind = "admin" | "reader" | "system";

export interface DashboardActivityActor {
  id: string | null;
  displayName: string;
  kind: DashboardActivityActorKind;
}

export interface DashboardActivityItem {
  id: string;
  action: string;
  category: DashboardActivityCategory;
  title: string;
  description: string | null;
  occurredAt: string;
  actor: DashboardActivityActor;
  href: string;
}

export interface DashboardActivityResult {
  items: DashboardActivityItem[];
  meta: {
    limit: number;
    generatedAt: string;
  };
}

type AuditTarget =
  | "article"
  | "magazine"
  | "comments"
  | "subscriptions"
  | "messages"
  | "categories";

interface AuditActivityDefinition {
  category: DashboardActivityCategory;
  permission: Permission;
  title: string;
  target: AuditTarget;
}

const AUDIT_ACTIVITY_DEFINITIONS = new Map<string, AuditActivityDefinition>([
  [
    "article.created",
    {
      category: "content",
      permission: "content:manage",
      title: "Article created",
      target: "article",
    },
  ],
  [
    "article.updated",
    {
      category: "content",
      permission: "content:manage",
      title: "Article updated",
      target: "article",
    },
  ],
  [
    "article.review_requested",
    {
      category: "content",
      permission: "content:manage",
      title: "Article submitted for review",
      target: "article",
    },
  ],
  [
    "article.scheduled",
    {
      category: "content",
      permission: "content:manage",
      title: "Article scheduled",
      target: "article",
    },
  ],
  [
    "article.published",
    {
      category: "content",
      permission: "content:manage",
      title: "Article published",
      target: "article",
    },
  ],
  [
    "article.unpublished",
    {
      category: "content",
      permission: "content:manage",
      title: "Article unpublished",
      target: "article",
    },
  ],
  [
    "article.archived",
    {
      category: "content",
      permission: "content:manage",
      title: "Article archived",
      target: "article",
    },
  ],
  [
    "magazine.created",
    {
      category: "content",
      permission: "magazines:manage",
      title: "Magazine created",
      target: "magazine",
    },
  ],
  [
    "magazine.updated",
    {
      category: "content",
      permission: "magazines:manage",
      title: "Magazine updated",
      target: "magazine",
    },
  ],
  [
    "magazine.published",
    {
      category: "content",
      permission: "magazines:manage",
      title: "Magazine published",
      target: "magazine",
    },
  ],
  [
    "magazine.archived",
    {
      category: "content",
      permission: "magazines:manage",
      title: "Magazine archived",
      target: "magazine",
    },
  ],
  [
    "magazine.restored",
    {
      category: "content",
      permission: "magazines:manage",
      title: "Magazine restored",
      target: "magazine",
    },
  ],
  [
    "comment.approved",
    {
      category: "comments",
      permission: "comments:moderate",
      title: "Comment approved",
      target: "comments",
    },
  ],
  [
    "comment.rejected",
    {
      category: "comments",
      permission: "comments:moderate",
      title: "Comment hidden",
      target: "comments",
    },
  ],
  [
    "comment.spam",
    {
      category: "comments",
      permission: "comments:moderate",
      title: "Comment hidden as spam",
      target: "comments",
    },
  ],
  [
    "comment.deleted",
    {
      category: "comments",
      permission: "comments:moderate",
      title: "Comment deleted",
      target: "comments",
    },
  ],
  [
    "subscription.requested",
    {
      category: "subscriptions",
      permission: "subscriptions:read",
      title: "New subscription request",
      target: "subscriptions",
    },
  ],
  [
    "subscription.verified",
    {
      category: "subscriptions",
      permission: "subscriptions:read",
      title: "Subscription confirmed",
      target: "subscriptions",
    },
  ],
  [
    "subscription.unsubscribed",
    {
      category: "subscriptions",
      permission: "subscriptions:read",
      title: "Subscription cancelled",
      target: "subscriptions",
    },
  ],
  [
    "subscription.email_failed",
    {
      category: "subscriptions",
      permission: "subscriptions:read",
      title: "Subscription email failed",
      target: "subscriptions",
    },
  ],
  [
    "category.created",
    {
      category: "administration",
      permission: "content:manage",
      title: "Category created",
      target: "categories",
    },
  ],
  [
    "category.updated",
    {
      category: "administration",
      permission: "content:manage",
      title: "Category updated",
      target: "categories",
    },
  ],
  [
    "category.archived",
    {
      category: "administration",
      permission: "content:manage",
      title: "Category archived",
      target: "categories",
    },
  ],
  [
    "category.restored",
    {
      category: "administration",
      permission: "content:manage",
      title: "Category restored",
      target: "categories",
    },
  ],
  [
    "category.reordered",
    {
      category: "administration",
      permission: "content:manage",
      title: "Category order updated",
      target: "categories",
    },
  ],
  [
    "conversation.replied",
    {
      category: "messages",
      permission: "messages:manage",
      title: "Conversation reply sent",
      target: "messages",
    },
  ],
  [
    "conversation.status_changed",
    {
      category: "messages",
      permission: "messages:manage",
      title: "Conversation status updated",
      target: "messages",
    },
  ],
]);

function hasPermission(
  permissions: readonly Permission[],
  permission: Permission,
): boolean {
  return permissions.includes(permission);
}

function metadataString(
  metadata: Record<string, unknown>,
  key: string,
): string | null {
  const value = metadata[key];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function activityHref(target: AuditTarget, entityId: string | null): string {
  switch (target) {
    case "article":
      return entityId
        ? `/admin/content/articles/${entityId}/edit`
        : "/admin/content/articles";
    case "magazine":
      return "/admin/content/magazines";
    case "comments":
      return "/admin/comments";
    case "subscriptions":
      return "/admin/subscriptions";
    case "messages":
      return "/admin/messages";
    case "categories":
      return "/admin/content/categories";
  }
}

function adminActor(
  actor: Pick<AdminUser, "id" | "displayName"> | null | undefined,
): DashboardActivityActor {
  if (!actor) {
    return {
      id: null,
      displayName: "System",
      kind: "system",
    };
  }

  return {
    id: actor.id,
    displayName: actor.displayName,
    kind: "admin",
  };
}

function commentModerationTitle(
  action: string,
  metadata: Record<string, unknown>,
): string {
  if (action === "comment.approved") {
    const previousStatus = metadataString(metadata, "previousStatus");
    return previousStatus === "rejected" || previousStatus === "spam"
      ? "Comment restored"
      : "Comment approved";
  }

  if (action === "comment.rejected") {
    return "Comment hidden";
  }

  if (action === "comment.spam") {
    return "Comment hidden as spam";
  }

  return "Comment deleted";
}

function compareActivityItems(
  left: DashboardActivityItem,
  right: DashboardActivityItem,
): number {
  return (
    right.occurredAt.localeCompare(left.occurredAt) ||
    right.id.localeCompare(left.id)
  );
}

export async function getDashboardActivity(options: {
  limit: number;
  permissions: readonly Permission[];
}): Promise<DashboardActivityResult> {
  const { limit, permissions } = options;

  const allowedDefinitions = [...AUDIT_ACTIVITY_DEFINITIONS.entries()].filter(
    ([, definition]) =>
      hasPermission(permissions, definition.permission),
  );
  const allowedActions = allowedDefinitions.map(([action]) => action);
  const canModerateComments = hasPermission(
    permissions,
    "comments:moderate",
  );
  const fetchLimit = limit + 1;

  const [auditLogs, submittedComments] = await Promise.all([
    allowedActions.length > 0
      ? AuditLog.findAll({
          where: { action: { [Op.in]: allowedActions } },
          include: [
            {
              model: AdminUser,
              as: "actor",
              required: false,
              attributes: ["id", "displayName"],
            },
          ],
          order: [
            ["createdAt", "DESC"],
            ["id", "DESC"],
          ],
          limit: fetchLimit,
        })
      : Promise.resolve([]),
    canModerateComments
      ? Comment.findAll({
          include: [
            {
              model: Article,
              as: "article",
              required: false,
              attributes: ["id", "title"],
            },
          ],
          order: [
            ["createdAt", "DESC"],
            ["id", "DESC"],
          ],
          limit: fetchLimit,
        })
      : Promise.resolve([]),
  ]);

  const articleIds = new Set<string>();
  const magazineIds = new Set<string>();

  for (const log of auditLogs) {
    if (log.entityType === "article" && log.entityId) {
      articleIds.add(log.entityId);
    }
    if (log.entityType === "magazine" && log.entityId) {
      magazineIds.add(log.entityId);
    }
    if (log.entityType === "comment") {
      const articleId = metadataString(log.metadata, "articleId");
      if (articleId) articleIds.add(articleId);
    }
  }
  for (const comment of submittedComments) {
    if (comment.articleId) articleIds.add(comment.articleId);
  }

  const [articles, magazines] = await Promise.all([
    articleIds.size > 0
      ? Article.findAll({
          where: {
            id: { [Op.in]: [...articleIds] },
          },
          attributes: ["id", "title"],
          paranoid: false,
        })
      : Promise.resolve([]),
    magazineIds.size > 0
      ? MagazineEdition.findAll({
          where: {
            id: { [Op.in]: [...magazineIds] },
          },
          attributes: ["id", "title"],
          paranoid: false,
        })
      : Promise.resolve([]),
  ]);

  const articleTitles = new Map(
    articles.map((article) => [article.id, article.title]),
  );
  const magazineTitles = new Map(
    magazines.map((magazine) => [magazine.id, magazine.title]),
  );

  const auditItems: DashboardActivityItem[] = [];

  for (const log of auditLogs) {
    const definition = AUDIT_ACTIVITY_DEFINITIONS.get(log.action);
    if (!definition) continue;

    const entityTitle =
      log.entityType === "article" && log.entityId
        ? (articleTitles.get(log.entityId) ?? null)
        : log.entityType === "magazine" && log.entityId
          ? (magazineTitles.get(log.entityId) ?? null)
          : null;
    const articleTitle = metadataString(log.metadata, "articleId")
      ? (articleTitles.get(metadataString(log.metadata, "articleId")!) ?? null)
      : null;
    const categoryName = metadataString(log.metadata, "name");

    let title = definition.title;
    let description: string | null = entityTitle;

    if (definition.category === "comments") {
      title = commentModerationTitle(log.action, log.metadata);
      description = articleTitle;
    } else if (definition.category === "administration") {
      description = categoryName;
    } else if (definition.category === "messages") {
      description = null;
    } else if (definition.category === "subscriptions") {
      description = null;
    }

    auditItems.push({
      id: `audit:${log.id}`,
      action: log.action,
      category: definition.category,
      title,
      description,
      occurredAt: log.createdAt.toISOString(),
      actor: adminActor(log.actor),
      href: activityHref(definition.target, log.entityId),
    });
  }

  const submittedCommentItems: DashboardActivityItem[] =
    submittedComments.map((comment) => ({
      id: `comment:${comment.id}`,
      action: "comment.submitted",
      category: "comments",
      title: "Comment submitted",
      description: comment.article?.title ?? null,
      occurredAt: comment.createdAt.toISOString(),
      actor: {
        id: null,
        displayName: comment.authorName,
        kind: "reader",
      },
      href: activityHref("comments", comment.id),
    }));

  const items = [...auditItems, ...submittedCommentItems]
    .sort(compareActivityItems)
    .slice(0, limit);

  return {
    items,
    meta: {
      limit,
      generatedAt: new Date().toISOString(),
    },
  };
}
