import { Router } from "express";
import { isDatabaseConfigured } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import type { AdminRouterOptions } from "./admin.js";

export function createLazyAdminRouter(
  options: AdminRouterOptions = {},
): Router {
  const router = Router();
  let loadedRouter: Router | undefined;
  let loadingRouter: Promise<Router> | undefined;

  router.use((request, response, next) => {
    if (!isDatabaseConfigured()) {
      response.setHeader("Cache-Control", "no-store");
      next(
        new ApiError(
          503,
          "ADMINISTRATION_UNAVAILABLE",
          "Administrative authentication is unavailable.",
        ),
      );
      return;
    }

    if (loadedRouter) {
      loadedRouter(request, response, next);
      return;
    }

    loadingRouter ??= import("./admin.js").then((module) =>
      module.createAdminRouter(options),
    );

    loadingRouter
      .then((adminRouter) => {
        loadedRouter = adminRouter;
        adminRouter(request, response, next);
      })
      .catch(next);
  });

  return router;
}
