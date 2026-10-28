import { Router, type RequestHandler } from "express";
import crypto from "crypto";
import { ContentView, Article, MagazineEdition, ContentShare } from "../models/index.js";
import { ApiError } from "../errors/api-error.js";
import { Op } from "sequelize";

function asyncHandler(
  fn: (req: any, res: any, next: any) => Promise<any>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

class HttpError extends ApiError {
  constructor(status: number, message: string) {
    super(status, "BAD_REQUEST", message);
    this.name = "HttpError";
  }
}

const router = Router();

function getClientIp(req: any): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    const part = forwarded.split(",")[0];
    if (part) return part.trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    const first = forwarded[0] as any;
    if (first) {
      const part = String(first).split(",")[0];
      if (part) return part.trim();
    }
  }
  const ip = (req as any).ip || ((req as any).socket && (req as any).socket.remoteAddress) || "";
  return String(ip || "");
}

function hashValue(value: string): string {
  if (!value) return "";
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getVisitorKey(req: any): string {
  const ip = getClientIp(req);
  const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "";
  const combined = `${ip}|${ua}`;
  return hashValue(combined).slice(0, 64);
}

router.post(
  "/track",
  asyncHandler(async (req, res) => {
    const { contentType, articleId, magazineId, referrer } = req.body || {};

    if (contentType !== "article" && contentType !== "magazine") {
      throw new HttpError(400, "contentType must be 'article' or 'magazine'");
    }

    if (contentType === "article") {
      if (!articleId) throw new HttpError(400, "articleId is required");
      const article = await Article.findOne({ where: { id: articleId } });
      if (!article) throw new HttpError(404, "Article not found");
      if (article.status !== "published") {
        res.status(202).json({ success: true, tracked: false });
        return;
      }
    } else if (contentType === "magazine") {
      if (!magazineId) throw new HttpError(400, "magazineId is required");
      const magazine = await MagazineEdition.findOne({ where: { id: magazineId } });
      if (!magazine) throw new HttpError(404, "Magazine not found");
      if (magazine.status !== "published") {
        res.status(202).json({ success: true, tracked: false });
        return;
      }
    }

    const visitorKey = getVisitorKey(req);
    const ip = getClientIp(req);
    const ipHash = hashValue(ip).slice(0, 64);
    const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"].slice(0, 512) : null;
    const ref = typeof referrer === "string" ? referrer.slice(0, 1024) : (typeof req.headers.referer === "string" ? req.headers.referer.slice(0, 1024) : null);

    const cutoff = new Date(Date.now() - 10000);
    const whereClause: any = {
      contentType,
      visitorKey,
      viewedAt: { [Op.gte]: cutoff },
    };
    if (contentType === "article") whereClause.articleId = articleId;
    else whereClause.magazineId = magazineId;

    const recent = await ContentView.findOne({ where: whereClause });
    if (recent) {
      res.status(200).json({ success: true, tracked: false, reason: "recent" });
      return;
    }

    await ContentView.create({
      contentType,
      articleId: contentType === "article" ? articleId : null,
      magazineId: contentType === "magazine" ? magazineId : null,
      visitorKey,
      ipHash,
      userAgent: ua,
      referrer: ref,
      viewedAt: new Date(),
    });

    res.status(201).json({ success: true, tracked: true });
  }),
);

router.post(
  "/share",
  asyncHandler(async (req, res) => {
    const { contentType, articleId, magazineId, platform, referrer } = req.body || {};

    if (contentType !== "article" && contentType !== "magazine") {
      throw new HttpError(400, "contentType must be 'article' or 'magazine'");
    }

    if (contentType === "article") {
      if (!articleId) throw new HttpError(400, "articleId is required");
      const article = await Article.findOne({ where: { id: articleId } });
      if (!article) throw new HttpError(404, "Article not found");
      if (article.status !== "published") {
        res.status(202).json({ success: true, tracked: false });
        return;
      }
    } else if (contentType === "magazine") {
      if (!magazineId) throw new HttpError(400, "magazineId is required");
      const magazine = await MagazineEdition.findOne({ where: { id: magazineId } });
      if (!magazine) throw new HttpError(404, "Magazine not found");
      if (magazine.status !== "published") {
        res.status(202).json({ success: true, tracked: false });
        return;
      }
    }

    const visitorKey = getVisitorKey(req);
    const ip = getClientIp(req);
    const ipHash = hashValue(ip).slice(0, 64);
    const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"].slice(0, 512) : null;
    const ref = typeof referrer === "string" ? referrer.slice(0, 1024) : (typeof req.headers.referer === "string" ? req.headers.referer.slice(0, 1024) : null);
    const plat = typeof platform === "string" ? platform.slice(0, 50) : null;

    await ContentShare.create({
      contentType,
      articleId: contentType === "article" ? articleId : null,
      magazineId: contentType === "magazine" ? magazineId : null,
      platform: plat,
      visitorKey,
      ipHash,
      userAgent: ua,
      referrer: ref,
      sharedAt: new Date(),
    });

    res.status(201).json({ success: true, tracked: true });
  }),
);

export default router;
