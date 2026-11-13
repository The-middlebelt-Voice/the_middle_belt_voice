import { Router } from "express";
import {
  countPublishedArticlesByCategory,
  countPublishedArticlesForCategory,
  getPublicCategory,
  listPublicCategories,
} from "../content/category-service.js";
import {
  getPublicArticleBySlug,
  listPublicArticles,
} from "../content/article-service.js";
import {
  getPublicMagazineBySlug,
  listPublicMagazines,
} from "../content/magazine-service.js";
import {
  serializePublicArticle,
  serializePublicCategory,
} from "../content/serializers.js";
import { serializePublicMagazine } from "../content/magazine-serializers.js";
import { listPublicTags } from "../content/tag-service.js";
import {
  articleSlugParamsSchema,
  categorySlugParamsSchema,
  publicArticleListQuerySchema,
} from "../content/validation.js";
import {
  magazineSlugParamsSchema,
  publicMagazineListQuerySchema,
} from "../content/magazine-validation.js";
import { parseInput } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import { getStorageAdapter } from "../media/storage.js";
import { logger } from "../config/logger.js";
import type { RateLimitStoreFactory } from "../middleware/rate-limit.js";
import { createPublicInteractionRouter } from "./public-interactions.js";
import { createPublicMessageRouter } from "./public-messages.js";
import { createPublicSubscriptionRouter } from "./public-subscriptions.js";

interface PublicContentRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

function listMeta(
  page: number,
  pageSize: number,
  total: number,
  sort: string,
  query: string | undefined,
) {
  return {
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    sort,
    query: query ?? null,
  };
}

export function createPublicContentRouter(
  options: PublicContentRouterOptions = {},
): Router {
  const router = Router();

  router.use(
    "/articles",
    createPublicInteractionRouter({
      rateLimitStoreFactory: options.rateLimitStoreFactory,
    }),
  );
  router.use(
    "/messages",
    createPublicMessageRouter({
      rateLimitStoreFactory: options.rateLimitStoreFactory,
    }),
  );
  router.use(
    "/subscribe",
    createPublicSubscriptionRouter({
      rateLimitStoreFactory: options.rateLimitStoreFactory,
    }),
  );

  router.get("/articles", async (request, response) => {
    const query = parseInput(publicArticleListQuerySchema, request.query);
    const { articles, total, sort } = await listPublicArticles(query);

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: articles.map(serializePublicArticle),
      meta: listMeta(query.page, query.limit, total, sort, query.q),
    });
  });

  router.get("/articles/:slug", async (request, response) => {
    const params = parseInput(articleSlugParamsSchema, request.params);
    const article = await getPublicArticleBySlug(params.slug);

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: serializePublicArticle(article),
    });
  });

  router.get("/categories", async (_request, response) => {
    const categories = await listPublicCategories();
    const counts = await countPublishedArticlesByCategory(
      categories.map((category) => category.id),
    );

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: categories.map((category) =>
        serializePublicCategory(category, counts.get(category.id) ?? 0),
      ),
    });
  });

  router.get("/categories/:slug", async (request, response) => {
    const params = parseInput(categorySlugParamsSchema, request.params);
    const category = await getPublicCategory(params.slug);
    const articleCount = await countPublishedArticlesForCategory(category.id);

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: serializePublicCategory(category, articleCount),
    });
  });

  // ── Magazines ────────────────────────────────────────────────────────────────

  router.get("/magazines", async (request, response) => {
    const query = parseInput(publicMagazineListQuerySchema, request.query);
    const { magazines, total, sort } = await listPublicMagazines(query);

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: magazines.map(serializePublicMagazine),
      meta: listMeta(query.page, query.limit, total, sort, query.q),
    });
  });

  router.get("/magazines/:slug", async (request, response) => {
    const params = parseInput(magazineSlugParamsSchema, request.params);
    const magazine = await getPublicMagazineBySlug(params.slug);

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: serializePublicMagazine(magazine),
    });
  });

  /**
   * Stream the readable file of a published magazine edition.
   *
   * The inline reader needs the PDF bytes as a same-origin response. Storage
   * buckets are usually served from a separate CDN origin that does not allow
   * cross-origin reads, so the file is streamed through the API instead of
   * being fetched directly by the browser.
   */
  router.get("/magazines/:slug/file", async (request, response) => {
    const params = parseInput(magazineSlugParamsSchema, request.params);
    const magazine = await getPublicMagazineBySlug(params.slug);
    const fileMedia = magazine.fileMedia;

    if (!fileMedia || fileMedia.visibility !== "public") {
      throw new ApiError(
        404,
        "NOT_FOUND",
        "This magazine edition does not have a publicly readable file.",
      );
    }

    const object = await getStorageAdapter().read(fileMedia.objectKey);

    response.setHeader(
      "Content-Type",
      object.contentType ?? fileMedia.mimeType ?? "application/pdf",
    );
    response.setHeader(
      "Content-Disposition",
      `${request.query.download === "1" ? "attachment" : "inline"}; filename="${encodeURIComponent(magazine.slug)}.pdf"`,
    );
    response.setHeader("Cache-Control", "public, max-age=300");

    if (object.contentLength !== null) {
      response.setHeader("Content-Length", String(object.contentLength));
    }

    object.stream.on("error", (error) => {
      logger.error(
        { err: error, magazineId: magazine.id },
        "Magazine file stream failed",
      );

      if (!response.headersSent) {
        response.status(500).end();
        return;
      }

      response.destroy(error);
    });

    object.stream.pipe(response);
  });

  // ── Topics ──────────────────────────────────────────────────────────────────

  router.get("/tags", async (_request, response) => {
    const tags = await listPublicTags();

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: tags,
    });
  });

  return router;
}
