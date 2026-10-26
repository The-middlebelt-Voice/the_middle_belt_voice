import type { MigrationFunction } from "../migrator.js";

export const up: MigrationFunction = async ({ context }) => {
  await context.sequelize.query(`
    CREATE INDEX "idx_articles_search_vector"
    ON "articles"
    USING GIN (
      (
        setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('english', coalesce("excerpt", '')), 'B') ||
        setweight(to_tsvector('english', coalesce("body", '')), 'C')
      )
    )
  `);

  await context.sequelize.query(`
    CREATE INDEX "idx_magazine_editions_search_vector"
    ON "magazine_editions"
    USING GIN (
      (
        setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('english', coalesce("edition_number", '')), 'B') ||
        setweight(to_tsvector('english', coalesce("description", '')), 'C')
      )
    )
  `);
};

export const down: MigrationFunction = async ({ context }) => {
  await context.sequelize.query(
    `DROP INDEX IF EXISTS "idx_magazine_editions_search_vector"`,
  );
  await context.sequelize.query(
    `DROP INDEX IF EXISTS "idx_articles_search_vector"`,
  );
};
