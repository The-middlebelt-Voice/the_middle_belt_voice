import { Router } from "express";
import { parseInput } from "../auth/validation.js";
import { getPublicArticleBySlug } from "../content/article-service.js";
import { articleSlugParamsSchema } from "../content/validation.js";
import {
  findRequestGuest,
  getOrCreateRequestGuest,
} from "../interactions/guest-identity.js";
import {
  createComment,
  getArticleInteractions,
  getArticleLikes,
  likeArticle,
  serializePublicComment,
  unlikeArticle,
} from "../interactions/service.js";
import {
  articleInteractionQuerySchema,
  createCommentSchema,
} from "../interactions/validation.js";
import {
  createCommentRateLimiter,
  createLikeRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";
import { requireJsonBody } from "../middleware/auth.js";

const commentPublishedMessage = "Your comment has been published.";
const commentReceivedMessage = "Your comment was received.";

export interface PublicInteractionRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

export function createPublicInteractionRouter(
  options: PublicInteractionRouterOptions = {},
): Router {
  const router = Router();
  const likeLimiter = createLikeRateLimiter(options.rateLimitStoreFactory);
  const commentLimiter = createCommentRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Vary", "Cookie");
    next();
  });

  router.get("/:slug/interactions", async (request, response) => {
    const params = parseInput(articleSlugParamsSchema, request.params);
    const query = parseInput(articleInteractionQuerySchema, request.query);
    const guest = await findRequestGuest(request);
    const interactions = await getArticleInteractions(
      params.slug,
      guest?.id ?? null,
      query,
    );

    response.status(200).json({ data: interactions });
  });

  router.post("/:slug/likes", likeLimiter, async (request, response) => {
    const params = parseInput(articleSlugParamsSchema, request.params);
    const article = await getPublicArticleBySlug(params.slug);
    const guest = await getOrCreateRequestGuest(request, response);
    const likes = await likeArticle(article, guest.id);

    response.status(200).json({ data: likes });
  });

  router.delete("/:slug/likes", likeLimiter, async (request, response) => {
    const params = parseInput(articleSlugParamsSchema, request.params);
    const article = await getPublicArticleBySlug(params.slug);
    const guest = await findRequestGuest(request);

    if (!guest) {
      const likes = await getArticleLikes(article, null);
      response.status(200).json({ data: likes });
      return;
    }

    const likes = await unlikeArticle(article, guest.id);
    response.status(200).json({ data: likes });
  });

  router.post(
    "/:slug/comments",
    commentLimiter,
    requireJsonBody,
    async (request, response) => {
      const params = parseInput(articleSlugParamsSchema, request.params);
      const input = parseInput(createCommentSchema, request.body);

      if (input.website.trim().length > 0) {
        response.status(202).json({
          data: {
            status: "pending",
            message: commentReceivedMessage,
          },
        });
        return;
      }

      const article = await getPublicArticleBySlug(params.slug);
      const guest = await getOrCreateRequestGuest(request, response);
      const comment = await createComment(article, guest.id, {
        authorName: input.authorName,
        body: input.body,
      });

      response.status(201).json({
        data: {
          id: comment.id,
          status: comment.status,
          message: commentPublishedMessage,
          comment: serializePublicComment(comment),
        },
      });
    },
  );

  return router;
}
