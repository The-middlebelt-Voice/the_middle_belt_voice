import { Router, type Request } from "express";
import { parseInput } from "../auth/validation.js";
import {
  archiveMagazine,
  createMagazine,
  deleteMagazine,
  getAdminMagazine,
  listAdminMagazines,
  publishMagazine,
  restoreMagazine,
  updateMagazine,
} from "../content/magazine-service.js";
import type { ContentRouterOptions } from "../content/router-options.js";
import { serializeAdminMagazine } from "../content/magazine-serializers.js";
import {
  createMagazineSchema,
  magazineIdParamsSchema,
  magazineListQuerySchema,
  updateMagazineSchema,
} from "../content/magazine-validation.js";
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

export function createAdminMagazinesRouter(
  options: ContentRouterOptions = {},
): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.use(requireAuth, requirePermission("magazines:manage"));

  router.get("/", async (request, response) => {
    const query = parseInput(magazineListQuerySchema, request.query);
    const { magazines, total } = await listAdminMagazines(query);

    response.status(200).json({
      data: magazines.map(serializeAdminMagazine),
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
      const input = parseInput(createMagazineSchema, request.body);
      const magazine = await createMagazine(input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(201).json({
        data: serializeAdminMagazine(magazine),
      });
    },
  );

  router.get("/:id", async (request, response) => {
    const params = parseInput(magazineIdParamsSchema, request.params);
    const magazine = await getAdminMagazine(params.id);

    response.status(200).json({
      data: serializeAdminMagazine(magazine),
    });
  });

  router.patch(
    "/:id",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(magazineIdParamsSchema, request.params);
      const input = parseInput(updateMagazineSchema, request.body);
      const magazine = await updateMagazine(params.id, input, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminMagazine(magazine),
      });
    },
  );

  router.post(
    "/:id/publish",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(magazineIdParamsSchema, request.params);
      const magazine = await publishMagazine(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminMagazine(magazine),
      });
    },
  );

  router.post(
    "/:id/archive",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(magazineIdParamsSchema, request.params);
      const magazine = await archiveMagazine(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminMagazine(magazine),
      });
    },
  );

  router.post(
    "/:id/restore",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(magazineIdParamsSchema, request.params);
      const magazine = await restoreMagazine(params.id, {
        ...writeOptions(request),
        revalidator: options.revalidator,
      });

      response.status(200).json({
        data: serializeAdminMagazine(magazine),
      });
    },
  );

  router.delete("/:id", requireCsrf, async (request, response) => {
    const params = parseInput(magazineIdParamsSchema, request.params);
    const deleted = await deleteMagazine(params.id, {
      ...writeOptions(request),
      revalidator: options.revalidator,
    });

    response.status(200).json({ data: deleted });
  });

  return router;
}
