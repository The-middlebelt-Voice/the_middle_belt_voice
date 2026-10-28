import type { Article } from "../models/article.js";
import type { MagazineEdition } from "../models/magazine-edition.js";

/**
 * Matches the public content queries: published, not archived, and already
 * past its publication time. Soft-deleted rows are excluded by Sequelize's
 * paranoid queries before these helpers are called.
 */
export function isEligibleArticle(article: Article, now = new Date()): boolean {
  return (
    article.status === "published" &&
    article.archivedAt === null &&
    article.publishedAt !== null &&
    article.publishedAt.getTime() <= now.getTime()
  );
}

export function isEligibleMagazine(
  magazine: MagazineEdition,
  now = new Date(),
): boolean {
  return (
    magazine.status === "published" &&
    magazine.publishedAt !== null &&
    magazine.publishedAt.getTime() <= now.getTime()
  );
}
