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
  serializePublicArticle,
  serializePublicCategory,
} from "../content/serializers.js";
import {
  articleSlugParamsSchema,
  categorySlugParamsSchema,
} from "../content/validation.js";
import { parseInput } from "../auth/validation.js";

export function createPublicContentRouter(): Router {
  const router = Router();

  router.get("/articles", async (_request, response) => {
    const articles = await listPublicArticles();

    response.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    response.status(200).json({
      data: articles.map(serializePublicArticle),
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

  return router;
}
