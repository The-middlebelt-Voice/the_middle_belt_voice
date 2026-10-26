import { QueryTypes } from "sequelize";
import { getSequelize } from "../database/sequelize.js";

export interface PublicTagSummary {
  id: string;
  name: string;
  slug: string;
  articleCount: number;
}

interface PublicTagRow {
  id: string;
  name: string;
  slug: string;
  articleCount: number | string;
}

export async function listPublicTags(): Promise<PublicTagSummary[]> {
  const rows = await getSequelize().query<PublicTagRow>(
    `
      SELECT
        "tags"."id",
        "tags"."name",
        "tags"."slug",
        COUNT(DISTINCT "articles"."id")::int AS "articleCount"
      FROM "tags"
      INNER JOIN "article_tags"
        ON "article_tags"."tag_id" = "tags"."id"
      INNER JOIN "articles"
        ON "articles"."id" = "article_tags"."article_id"
       AND "articles"."status" = 'published'
       AND "articles"."archived_at" IS NULL
       AND "articles"."published_at" <= NOW()
       AND "articles"."deleted_at" IS NULL
      INNER JOIN "categories"
        ON "categories"."id" = "articles"."category_id"
       AND "categories"."is_active" = TRUE
      GROUP BY "tags"."id", "tags"."name", "tags"."slug"
      ORDER BY "tags"."name" ASC
    `,
    { type: QueryTypes.SELECT },
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    articleCount: Number(row.articleCount),
  }));
}
