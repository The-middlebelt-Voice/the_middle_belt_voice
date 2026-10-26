import { Router, type Request } from "express";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
  requireJsonBody,
  requirePermission,
} from "../middleware/auth.js";
import { parseInput } from "../auth/validation.js";
import {
  deleteComment,
  listAdminComments,
  moderateComment,
  serializeAdminComment,
} from "../interactions/service.js";
import {
  adminCommentListQuerySchema,
  commentIdParamsSchema,
  moderateCommentSchema,
} from "../interactions/validation.js";

function writeOptions(request: Request) {
  const auth = getAuthContext(request);

  return {
    actorId: auth.user.id,
    requestId: String(request.id),
  };
}

export function createAdminCommentsRouter(): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.use(requireAuth, requirePermission("comments:moderate"));

  router.get("/", async (request, response) => {
    const query = parseInput(adminCommentListQuerySchema, request.query);
    const { comments, total } = await listAdminComments(query);

    response.status(200).json({
      data: comments.map(serializeAdminComment),
      meta: {
        total,
        limit: query.limit,
        offset: query.offset,
      },
    });
  });

  router.patch(
    "/:id",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(commentIdParamsSchema, request.params);
      const input = parseInput(moderateCommentSchema, request.body);
      const comment = await moderateComment(
        params.id,
        input,
        writeOptions(request),
      );

      response.status(200).json({
        data: serializeAdminComment(comment),
      });
    },
  );

  router.delete("/:id", requireCsrf, async (request, response) => {
    const params = parseInput(commentIdParamsSchema, request.params);

    await deleteComment(params.id, writeOptions(request));

    response.status(204).end();
  });

  return router;
}
