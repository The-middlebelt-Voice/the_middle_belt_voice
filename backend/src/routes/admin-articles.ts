import { Router, type Request } from "express";
import { parseInput } from "../auth/validation.js";
import {
  archiveArticle,
  createArticle,
  deleteArticle,
  getAdminArticle,
  listAdminArticles,
  publishArticle,
  scheduleArticle,
  submitArticleForReview,
  unpublishArticle,
  updateArticle,
} from "../content/article-service.js";
import type { ContentRouterOptions } from "../content/router-options.js";
import { serializeAdminArticle } from "../content/serializers.js";
import {
  articleIdParamsSchema,
  articleListQuerySchema,
  createArticleSchema,
  scheduleArticleSchema,
  updateArticleSchema,
} from "../content/validation.js";
import { sendArticleAlerts } from "../email/article-alerts.js";
import { logger } from "../config/logger.js";
import { getAuthContext } from "../middleware/auth.js";
import {
  requireAuth,
  requireCsrf,
  requireJsonBody,
  requirePermission,
} from "../middleware/auth.js";

function writeOptions(request: Request) {
  const auth = getAuthContext(request);

  return {
    actorId: auth.user.id,
    requestId: String(request.id),
  };
}

export function createAdminArticlesRouter(
  options: ContentRouterOptions = {},
): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.use(requireAuth, requirePermission("content:manage"));

  router.get("/", async (request, response) => {
    const query = parseInput(articleListQuerySchema, request.query);
    const { articles, total } = await listAdminArticles(query);

    response.status(200).json({
      data: articles.map(serializeAdminArticle),
      meta: {
        total,
        limit: query.limit,
        offset: query.offset,
      },
    });
  });

  router.post(
    "/",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const input = parseInput(createArticleSchema, request.body);
      const article = await createArticle(input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(201).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.get("/:id", async (request, response) => {
    const params = parseInput(articleIdParamsSchema, request.params);
    const article = await getAdminArticle(params.id);

    response.status(200).json({
      data: serializeAdminArticle(article),
    });
  });

  router.patch(
    "/:id",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const input = parseInput(updateArticleSchema, request.body);
      const article = await updateArticle(params.id, input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.post(
    "/:id/submit-review",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const article = await submitArticleForReview(
        params.id,
        writeOptions(request),
      );

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.post(
    "/:id/schedule",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const input = parseInput(scheduleArticleSchema, request.body);
      const article = await scheduleArticle(params.id, input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.post(
    "/:id/publish",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const article = await publishArticle(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      // Fire-and-forget article alert fan-out. Errors must not affect the
      // admin response.
      void sendArticleAlerts(article.id).catch((error) => {
        logger.error(
          { err: error, articleId: article.id },
          "Article alert fan-out failed for admin publish action",
        );
      });

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.post(
    "/:id/unpublish",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const article = await unpublishArticle(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.post(
    "/:id/archive",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(articleIdParamsSchema, request.params);
      const article = await archiveArticle(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminArticle(article),
      });
    },
  );

  router.delete("/:id", requireCsrf, async (request, response) => {
    const params = parseInput(articleIdParamsSchema, request.params);
    const deleted = await deleteArticle(params.id, {
      ...writeOptions(request),
      revalidator: options.revalidator,
    });

    response.status(200).json({ data: deleted });
  });

  return router;
}
