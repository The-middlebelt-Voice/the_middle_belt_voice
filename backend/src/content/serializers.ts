import type { Article } from "../models/article.js";
import type { Category } from "../models/category.js";
import type { MediaAsset } from "../models/media-asset.js";
import type { Tag } from "../models/tag.js";
import { resolvePublicMediaUrl } from "../media/public-url.js";
import { sanitizeArticleBody } from "./text.js";

interface SourceReference {
  title: string;
  url: string | null;
  publisher: string | null;
}

function asSourceReferences(value: unknown[]): SourceReference[] {
  const references: SourceReference[] = [];

  for (const candidate of value) {
    if (
      typeof candidate !== "object" ||
      candidate === null ||
      Array.isArray(candidate)
    ) {
      continue;
    }

    const record = candidate as Record<string, unknown>;

    if (typeof record.title !== "string" || record.title.length === 0) {
      continue;
    }

    references.push({
      title: record.title,
      url: typeof record.url === "string" ? record.url : null,
      publisher:
        typeof record.publisher === "string" ? record.publisher : null,
    });
  }

  return references;
}

function serializeTag(tag: Tag) {
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
  };
}

function serializeAdminMedia(media: MediaAsset | null | undefined) {
  if (!media) {
    return null;
  }

  return {
    id: media.id,
    originalName: media.originalName,
    mimeType: media.mimeType,
    kind: media.kind,
    visibility: media.visibility,
    width: media.width,
    height: media.height,
  };
}

function serializePublicMedia(media: MediaAsset | null | undefined) {
  if (!media || media.visibility !== "public") {
    return null;
  }

  return {
    id: media.id,
    mimeType: media.mimeType,
    kind: media.kind,
    width: media.width,
    height: media.height,
    publicUrl: resolvePublicMediaUrl(media),
  };
}

export function serializeAdminCategory(category: Category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

export function serializePublicCategory(
  category: Category,
  publishedArticleCount = 0,
) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    articleCount: publishedArticleCount,
  };
}

export function serializeAdminArticle(article: Article) {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    body: sanitizeArticleBody(article.body),
    status: article.status,
    format: article.format,
    category: article.category
      ? {
          id: article.category.id,
          name: article.category.name,
          slug: article.category.slug,
          isActive: article.category.isActive,
        }
      : null,
    author: article.author
      ? {
          id: article.author.id,
          displayName: article.author.displayName,
        }
      : null,
    byline: article.byline,
    tags: (article.tags ?? [])
      .map(serializeTag)
      .sort((left, right) => left.name.localeCompare(right.name)),
    featuredMedia: serializeAdminMedia(article.featuredMedia),
    editorialNotes: article.editorialNotes,
    sourceReferences: asSourceReferences(article.sourceReferences),
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    canonicalUrl: article.canonicalUrl,
    publishedAt: article.publishedAt,
    scheduledFor: article.scheduledFor,
    archivedAt: article.archivedAt,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
  };
}

export function serializePublicArticle(article: Article) {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    body: sanitizeArticleBody(article.body),
    format: article.format,
    category: article.category
      ? {
          id: article.category.id,
          name: article.category.name,
          slug: article.category.slug,
        }
      : null,
    byline: article.byline,
    tags: (article.tags ?? [])
      .map(serializeTag)
      .sort((left, right) => left.name.localeCompare(right.name)),
    featuredMedia: serializePublicMedia(article.featuredMedia),
    sourceReferences: asSourceReferences(article.sourceReferences),
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    canonicalUrl: article.canonicalUrl,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
  };
}
