import { Router } from "express";
import { isDatabaseConfigured } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";

export function createLazyPublicContentRouter(): Router {
  const router = Router();
  let loadedRouter: Router | undefined;
  let loadingRouter: Promise<Router> | undefined;

  router.use((request, response, next) => {
    if (!/^\/(?:articles|categories|magazines|tags)(?:\/|$)/.test(request.path)) {
      next();
      return;
    }

    if (!isDatabaseConfigured()) {
      response.setHeader("Cache-Control", "no-store");
      next(
        new ApiError(
          503,
          "CONTENT_UNAVAILABLE",
          "Published content is unavailable.",
        ),
      );
      return;
    }

    if (loadedRouter) {
      loadedRouter(request, response, next);
      return;
    }

    loadingRouter ??= import("./public-content.js").then((module) =>
      module.createPublicContentRouter(),
    );

    loadingRouter
      .then((contentRouter) => {
        loadedRouter = contentRouter;
        contentRouter(request, response, next);
      })
      .catch(next);
  });

  return router;
}
