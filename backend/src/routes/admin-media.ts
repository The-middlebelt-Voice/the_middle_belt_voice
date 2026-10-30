/**
 * Admin media upload and management routes.
 *
 * POST   /api/admin/media          — upload a file (multipart/form-data)
 * GET    /api/admin/media          — list uploaded media assets
 * GET    /api/admin/media/:id      — get a single asset (with signed URL if private)
 * DELETE /api/admin/media/:id      — delete an asset
 */

import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import { env } from "../config/env.js";
import { ApiError } from "../errors/api-error.js";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
  requirePermission,
} from "../middleware/auth.js";
import {
  createMediaAsset,
  deleteMediaAsset,
  getSignedUrl,
  listMediaAssets,
  ALLOWED_MIME_TYPES,
} from "../media/media-service.js";
import { resolvePublicMediaUrl } from "../media/public-url.js";
import { MediaAsset } from "../models/media-asset.js";
import type { MediaKind } from "../models/media-asset.js";

// ─── Multer configuration ─────────────────────────────────────────────────────

/** Shared file filter for both single and batch upload endpoints. */
function mimeTypeFilter(
  _req: import("express").Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback,
) {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    callback(null, true);
  } else {
    callback(
      new ApiError(
        415,
        "UNSUPPORTED_FILE_TYPE",
        `Files of type '${file.mimetype}' are not accepted. Allowed types: JPEG, PNG, WebP, GIF, AVIF, PDF.`,
      ) as unknown as Error,
    );
  }
}

/**
 * Single-file upload multer — used by POST /api/admin/media.
 * Memory storage: file bytes land in req.file.buffer.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MEDIA_MAX_BYTES,
    files: 1,
  },
  fileFilter: mimeTypeFilter,
});

/**
 * Multi-file upload multer — used by POST /api/admin/media/batch.
 * Accepts the same "file" field up to 20 times.
 */
const uploadMany = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MEDIA_MAX_BYTES,
    files: 20,
  },
  fileFilter: mimeTypeFilter,
});

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const assetIdSchema = z.object({
  id: z.string().uuid("Invalid media asset ID"),
});

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  kind: z.enum(["image", "document", "other"]).optional(),
});

const uploadBodySchema = z.object({
  visibility: z.enum(["public", "private"]).default("public"),
  width: z.coerce.number().int().positive().optional(),
  height: z.coerce.number().int().positive().optional(),
});

// ─── Serializer ───────────────────────────────────────────────────────────────

function serializeAsset(asset: MediaAsset) {
  return {
    id: asset.id,
    storageProvider: asset.storageProvider,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    kind: asset.kind,
    visibility: asset.visibility,
    width: asset.width,
    height: asset.height,
    publicUrl: resolvePublicMediaUrl(asset),
    uploadedById: asset.uploadedById,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

// ─── Router ───────────────────────────────────────────────────────────────────

export function createAdminMediaRouter(): Router {
  const router = Router();

  // All admin media responses must not be cached.
  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  // All routes require an authenticated session with media:manage permission.
  router.use(requireAuth, requirePermission("media:manage"));

  // ── List media assets ──────────────────────────────────────────────────────

  router.get("/", async (request, response) => {
    const query = parseInput(listQuerySchema, request.query);
    const { assets, total } = await listMediaAssets({
      limit: query.limit,
      offset: query.offset,
      kind: query.kind as MediaKind | undefined,
    });

    response.status(200).json({
      data: assets.map(serializeAsset),
      meta: {
        total,
        limit: query.limit ?? 50,
        offset: query.offset ?? 0,
      },
    });
  });

  // ── Upload a file ──────────────────────────────────────────────────────────

  router.post(
    "/",
    requireCsrf,
    upload.single("file"),
    async (request, response) => {
      if (!request.file) {
        throw new ApiError(400, "MISSING_FILE", "A file must be attached with the key 'file'.");
      }

      const auth = getAuthContext(request);
      const body = parseInput(uploadBodySchema, request.body);

      const asset = await createMediaAsset({
        buffer: request.file.buffer,
        originalName: request.file.originalname,
        mimeType: request.file.mimetype,
        uploadedById: auth.user.id,
        visibility: body.visibility,
        width: body.width ?? null,
        height: body.height ?? null,
      });

      response.status(201).json({ data: serializeAsset(asset) });
    },
  );

  // ── Batch upload (up to 20 files) ──────────────────────────────────────────

  router.post(
    "/batch",
    requireCsrf,
    uploadMany.array("file", 20),
    async (request, response) => {
      const files = request.files as Express.Multer.File[] | undefined;

      if (!files || files.length === 0) {
        throw new ApiError(400, "MISSING_FILE", "At least one file must be attached with the key 'file'.");
      }

      if (files.length > 20) {
        throw new ApiError(400, "TOO_MANY_FILES", "A maximum of 20 files may be uploaded at once.");
      }

      const auth = getAuthContext(request);
      const body = parseInput(uploadBodySchema, request.body);

      const assets = await Promise.all(
        files.map((file) =>
          createMediaAsset({
            buffer: file.buffer,
            originalName: file.originalname,
            mimeType: file.mimetype,
            uploadedById: auth.user.id,
            visibility: body.visibility,
            width: body.width ?? null,
            height: body.height ?? null,
          }),
        ),
      );

      response.status(201).json({ data: assets.map(serializeAsset) });
    },
  );

  // ── Get single asset (+ signed URL for private) ────────────────────────────

  router.get("/:id", async (request, response) => {
    const params = parseInput(assetIdSchema, request.params);
    const asset = await MediaAsset.findByPk(params.id);

    if (!asset) {
      throw new ApiError(404, "NOT_FOUND", "Media asset not found.");
    }

    let signedUrl: string | null = null;

    if (asset.visibility === "private") {
      signedUrl = await getSignedUrl(asset.id);
    }

    response.status(200).json({
      data: {
        ...serializeAsset(asset),
        signedUrl,
      },
    });
  });

  // ── Delete asset ───────────────────────────────────────────────────────────

  router.delete("/:id", requireCsrf, async (request, response) => {
    const params = parseInput(assetIdSchema, request.params);
    await deleteMediaAsset(params.id);
    response.status(204).end();
  });

  return router;
}
