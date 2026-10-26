import { Router } from "express";
import { getAuthContext } from "../middleware/auth.js";
import {
  createCategory,
  getAdminCategory,
  listAdminCategories,
  reorderCategories,
  setCategoryActive,
  updateCategory,
} from "../content/category-service.js";
import { serializeAdminCategory } from "../content/serializers.js";
import type { ContentRouterOptions } from "../content/router-options.js";
import { parseInput } from "../auth/validation.js";
import {
  createCategorySchema,
  categoryIdParamsSchema,
  reorderCategoriesSchema,
  updateCategorySchema,
} from "../content/validation.js";
import {
  requireAuth,
  requireCsrf,
  requireJsonBody,
  requirePermission,
} from "../middleware/auth.js";
import type { Request } from "express";

function writeOptions(request: Request) {
  const auth = getAuthContext(request);

  return {
    actorId: auth.user.id,
    requestId: String(request.id),
  };
}

export function createAdminCategoriesRouter(
  options: ContentRouterOptions = {},
): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.use(requireAuth, requirePermission("content:manage"));

  router.get("/", async (_request, response) => {
    const categories = await listAdminCategories();

    response.status(200).json({
      data: categories.map(serializeAdminCategory),
    });
  });

  router.post(
    "/",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const input = parseInput(createCategorySchema, request.body);
      const category = await createCategory(input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(201).json({
        data: serializeAdminCategory(category),
      });
    },
  );

  router.patch(
    "/reorder",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const input = parseInput(reorderCategoriesSchema, request.body);

      await reorderCategories(input.items, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });
      const categories = await listAdminCategories();

      response.status(200).json({
        data: categories.map(serializeAdminCategory),
      });
    },
  );

  router.get("/:id", async (request, response) => {
    const params = parseInput(categoryIdParamsSchema, request.params);
    const category = await getAdminCategory(params.id);

    response.status(200).json({
      data: serializeAdminCategory(category),
    });
  });

  router.patch(
    "/:id",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(categoryIdParamsSchema, request.params);
      const input = parseInput(updateCategorySchema, request.body);
      const category = await updateCategory(params.id, input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminCategory(category),
      });
    },
  );

  router.post(
    "/:id/archive",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(categoryIdParamsSchema, request.params);
      const category = await setCategoryActive(params.id, false, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminCategory(category),
      });
    },
  );

  router.post(
    "/:id/restore",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(categoryIdParamsSchema, request.params);
      const category = await setCategoryActive(params.id, true, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminCategory(category),
      });
    },
  );

  return router;
}
