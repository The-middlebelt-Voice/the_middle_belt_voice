import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import crypto from "crypto";
import { Op, type Transaction } from "sequelize";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { ContentView, Article, MagazineEdition, ContentShare } from "../models/index.js";
import {
  isEligibleArticle,
  isEligibleMagazine,
} from "../analytics/content-eligibility.js";
import {
  createAnalyticsShareRateLimiter,
  createAnalyticsTrackRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

const contentEventSchema = z.object({
  contentType: z.enum(["article", "magazine"]),
  articleId: z.string().uuid().optional(),
  magazineId: z.string().uuid().optional(),
  referrer: z.string().max(1024).optional(),
});

const shareEventSchema = contentEventSchema.extend({
  platform: z.string().trim().max(50).optional(),
});

const ALLOWED_SHARE_PLATFORMS = new Set([
  "web-share",
  "copy-link",
  "whatsapp",
  "facebook",
  "x",
  "twitter",
  "linkedin",
  "telegram",
  "email",
  "other",
]);

const VIEW_DEDUPE_WINDOW_MS = 10_000;
const SHARE_DEDUPE_WINDOW_MS = 10_000;

export interface PublicAnalyticsRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

function getClientIp(request: Request): string {
  return String(request.ip ?? request.socket.remoteAddress ?? "");
}

function hashValue(value: string): string {
  if (!value) return "";
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getVisitorKey(request: Request): string {
  const ip = getClientIp(request);
  const ua =
    typeof request.headers["user-agent"] === "string"
      ? request.headers["user-agent"]
      : "";
  return hashValue(`${ip}|${ua}`).slice(0, 64);
}

function getReferrer(
  request: Request,
  supplied: string | undefined,
): string | null {
  if (supplied) {
    return supplied.slice(0, 1024);
  }

  return typeof request.headers.referer === "string"
    ? request.headers.referer.slice(0, 1024)
    : null;
}

function normalizePlatform(platform: string | undefined): string {
  const normalized = platform?.toLowerCase() ?? "other";
  return ALLOWED_SHARE_PLATFORMS.has(normalized) ? normalized : "other";
}

async function resolveContent(
  input: z.infer<typeof contentEventSchema>,
): Promise<
  | { contentType: "article"; id: string; eligible: boolean }
  | { contentType: "magazine"; id: string; eligible: boolean }
> {
  if (input.contentType === "article") {
    if (!input.articleId) {
      throw new ApiError(400, "VALIDATION_ERROR", "articleId is required");
    }

    const article = await Article.findByPk(input.articleId);

    if (!article) {
      throw new ApiError(404, "CONTENT_NOT_FOUND", "Article not found");
    }

    return {
      contentType: "article",
      id: article.id,
      eligible: isEligibleArticle(article),
    };
  }

  if (!input.magazineId) {
    throw new ApiError(400, "VALIDATION_ERROR", "magazineId is required");
  }

  const magazine = await MagazineEdition.findByPk(input.magazineId);

  if (!magazine) {
    throw new ApiError(404, "CONTENT_NOT_FOUND", "Magazine not found");
  }

  return {
    contentType: "magazine",
    id: magazine.id,
    eligible: isEligibleMagazine(magazine),
  };
}

async function withVisitorLock<T>(
  lockParts: string[],
  callback: (transaction: Transaction) => Promise<T>,
): Promise<T> {
  const sequelize = getSequelize();

  return sequelize.transaction(async (transaction) => {
    await sequelize.query("SELECT pg_advisory_xact_lock(hashtext(:key))", {
      replacements: { key: lockParts.join(":") },
      transaction,
    });

    return callback(transaction);
  });
}

export function createPublicAnalyticsRouter(
  options: PublicAnalyticsRouterOptions = {},
): Router {
  const router = Router();
  const trackLimiter = createAnalyticsTrackRateLimiter(
    options.rateLimitStoreFactory,
  );
  const shareLimiter = createAnalyticsShareRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/track",
    trackLimiter,
    asyncHandler(async (request, response) => {
      const input = parseInput(contentEventSchema, request.body ?? {});
      const content = await resolveContent(input);

      if (!content.eligible) {
        response.status(202).json({ success: true, tracked: false });
        return;
      }

      const visitorKey = getVisitorKey(request);
      const ipHash = hashValue(getClientIp(request)).slice(0, 64);
      const userAgent =
        typeof request.headers["user-agent"] === "string"
          ? request.headers["user-agent"].slice(0, 512)
          : null;

      const tracked = await withVisitorLock(
        ["view", content.contentType, content.id, visitorKey],
        async (transaction) => {
          const cutoff = new Date(Date.now() - VIEW_DEDUPE_WINDOW_MS);
          const where =
            content.contentType === "article"
              ? {
                  contentType: "article" as const,
                  articleId: content.id,
                  visitorKey,
                  viewedAt: { [Op.gte]: cutoff },
                }
              : {
                  contentType: "magazine" as const,
                  magazineId: content.id,
                  visitorKey,
                  viewedAt: { [Op.gte]: cutoff },
                };

          const recent = await ContentView.findOne({
            where,
            transaction,
          });

          if (recent) {
            return false;
          }

          await ContentView.create(
            {
              contentType: content.contentType,
              articleId:
                content.contentType === "article" ? content.id : null,
              magazineId:
                content.contentType === "magazine" ? content.id : null,
              visitorKey,
              ipHash,
              userAgent,
              referrer: getReferrer(request, input.referrer),
              viewedAt: new Date(),
            },
            { transaction },
          );

          return true;
        },
      );

      response
        .status(tracked ? 201 : 200)
        .json(
          tracked
            ? { success: true, tracked: true }
            : { success: true, tracked: false, reason: "recent" },
        );
    }),
  );

  router.post(
    "/share",
    shareLimiter,
    asyncHandler(async (request, response) => {
      const input = parseInput(shareEventSchema, request.body ?? {});
      const content = await resolveContent(input);

      if (!content.eligible) {
        response.status(202).json({ success: true, tracked: false });
        return;
      }

      const visitorKey = getVisitorKey(request);
      const ipHash = hashValue(getClientIp(request)).slice(0, 64);
      const userAgent =
        typeof request.headers["user-agent"] === "string"
          ? request.headers["user-agent"].slice(0, 512)
          : null;
      const platform = normalizePlatform(input.platform);

      const tracked = await withVisitorLock(
        ["share", content.contentType, content.id, visitorKey, platform],
        async (transaction) => {
          const cutoff = new Date(Date.now() - SHARE_DEDUPE_WINDOW_MS);
          const where =
            content.contentType === "article"
              ? {
                  contentType: "article" as const,
                  articleId: content.id,
                  visitorKey,
                  platform,
                  sharedAt: { [Op.gte]: cutoff },
                }
              : {
                  contentType: "magazine" as const,
                  magazineId: content.id,
                  visitorKey,
                  platform,
                  sharedAt: { [Op.gte]: cutoff },
                };

          const recent = await ContentShare.findOne({ where, transaction });

          if (recent) {
            return false;
          }

          await ContentShare.create(
            {
              contentType: content.contentType,
              articleId:
                content.contentType === "article" ? content.id : null,
              magazineId:
                content.contentType === "magazine" ? content.id : null,
              platform,
              visitorKey,
              ipHash,
              userAgent,
              referrer: getReferrer(request, input.referrer),
              sharedAt: new Date(),
            },
            { transaction },
          );

          return true;
        },
      );

      response
        .status(tracked ? 201 : 200)
        .json(
          tracked
            ? { success: true, tracked: true }
            : { success: true, tracked: false, reason: "recent" },
        );
    }),
  );

  return router;
}

export default createPublicAnalyticsRouter();
