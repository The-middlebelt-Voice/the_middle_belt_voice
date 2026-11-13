/**
 * Media service — validates, uploads, and manages media assets.
 *
 * All file bytes are processed server-side. Credentials and storage keys are
 * never sent to clients. Public URLs are derived from the storage adapter;
 * private files use short-lived signed URLs generated on demand.
 */

import { ApiError } from "../errors/api-error.js";
import { MediaAsset } from "../models/media-asset.js";
import type { MediaKind, MediaVisibility } from "../models/media-asset.js";
import { resolvePublicMediaUrl } from "./public-url.js";
import {
  computeChecksum,
  generateObjectKey,
  getStorageAdapter,
} from "./storage.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

// ─── Allowed types ────────────────────────────────────────────────────────────

/** Allowed MIME types for article cover images. */
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

/** Allowed MIME types for magazine PDF files. */
const ALLOWED_DOCUMENT_TYPES = new Set(["application/pdf"]);

/** All allowed MIME types combined. */
export const ALLOWED_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_DOCUMENT_TYPES,
]);

/**
 * Derive the media kind from a MIME type.
 */
export function mimeTypeToKind(mimeType: string): MediaKind {
  if (ALLOWED_IMAGE_TYPES.has(mimeType)) return "image";
  if (ALLOWED_DOCUMENT_TYPES.has(mimeType)) return "document";
  return "other";
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UploadFileOptions {
  /** Raw file buffer (already read into memory by multer). */
  buffer: Buffer;
  /** Original client-supplied filename (used to generate the object key). */
  originalName: string;
  /**
   * MIME type verified by the server (from multer / file-type detection).
   * Do NOT trust the client Content-Type alone.
   */
  mimeType: string;
  /** The authenticated admin user ID. */
  uploadedById: string;
  /**
   * Whether the file should be publicly accessible without authentication.
   * Use `public` for article images and magazine covers.
   * Use `private` for magazine PDF files (accessed via signed URLs).
   */
  visibility: MediaVisibility;
  /** Image dimensions, when available from the upload request. */
  width?: number | null;
  height?: number | null;
}

export interface MediaAssetRecord {
  id: string;
  storageProvider: string;
  bucket: string | null;
  objectKey: string;
  originalName: string;
  mimeType: string;
  byteSize: string;
  checksumSha256: string | null;
  kind: MediaKind;
  visibility: MediaVisibility;
  width: number | null;
  height: number | null;
  uploadedById: string | null;
  publicUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Validate the upload before touching storage.
 * Throws ApiError on validation failure.
 */
export function validateUpload(options: UploadFileOptions): void {
  const maxBytes = env.MEDIA_MAX_BYTES;

  if (options.buffer.length === 0) {
    throw new ApiError(400, "INVALID_FILE", "The uploaded file is empty.");
  }

  if (options.buffer.length > maxBytes) {
    throw new ApiError(
      413,
      "FILE_TOO_LARGE",
      `The uploaded file exceeds the maximum size of ${Math.round(maxBytes / 1_048_576)} MiB.`,
    );
  }

  if (!ALLOWED_MIME_TYPES.has(options.mimeType)) {
    throw new ApiError(
      415,
      "UNSUPPORTED_FILE_TYPE",
      `Files of type '${options.mimeType}' are not accepted. Allowed types: JPEG, PNG, WebP, GIF, AVIF, PDF.`,
    );
  }

  if (!options.originalName || options.originalName.trim().length === 0) {
    throw new ApiError(
      400,
      "INVALID_FILE",
      "A valid original filename is required.",
    );
  }
}

// ─── Create ───────────────────────────────────────────────────────────────────

/**
 * Validate, upload, and create a MediaAsset database record.
 * Returns the persisted record including its generated public URL.
 */
export async function createMediaAsset(
  options: UploadFileOptions,
): Promise<MediaAsset> {
  validateUpload(options);

  const kind = mimeTypeToKind(options.mimeType);
  const checksum = computeChecksum(options.buffer);
  const objectKey = generateObjectKey(options.originalName, kind);
  const storage = getStorageAdapter();

  // Upload to storage first — if this fails we never create the DB record.
  await storage.put(objectKey, {
    body: options.buffer,
    contentType: options.mimeType,
    checksumSha256: checksum,
  });

  // Derive the public URL now so it can be stored alongside the asset.
  const publicUrl =
    options.visibility === "public"
      ? (storage.getPublicUrl(objectKey) ?? null)
      : null;

  let asset: MediaAsset;

  try {
    asset = await MediaAsset.create(
      {
        storageProvider: storage.providerName,
        bucket: storage.bucketName ?? null,
        objectKey,
        originalName: options.originalName,
        mimeType: options.mimeType,
        byteSize: String(options.buffer.length),
        checksumSha256: checksum,
        kind,
        visibility: options.visibility,
        width: options.width ?? null,
        height: options.height ?? null,
        uploadedById: options.uploadedById,
        publicUrl: publicUrl ?? null,
      },
    );
  } catch (error) {
    // DB write failed — clean up the already-uploaded object so we do not
    // leave orphaned files in storage.
    logger.warn(
      { objectKey, err: error },
      "MediaAsset DB insert failed after storage put; cleaning up object",
    );
    await storage.delete(objectKey).catch(() => undefined);
    throw error;
  }

  return asset;
}

// ─── Delete ───────────────────────────────────────────────────────────────────

/**
 * Delete a media asset from both storage and the database.
 *
 * Safety guard: refuses to delete an asset that is still referenced by a
 * published article or magazine to prevent breaking live content.
 * Pass `force: true` to skip this check (admin-only).
 */
export async function deleteMediaAsset(
  assetId: string,
  options: { force?: boolean } = {},
): Promise<void> {
  const asset = await MediaAsset.findByPk(assetId);

  if (!asset) {
    throw new ApiError(404, "NOT_FOUND", "Media asset not found.");
  }

  if (!options.force) {
    // Lazy-import to avoid circular dependencies.
    const { Article } = await import("../models/index.js");
    const { MagazineEdition } = await import("../models/index.js");

    const articleRef = await Article.findOne({
      where: { featuredMediaId: assetId },
      attributes: ["id"],
    });

    if (articleRef) {
      throw new ApiError(
        409,
        "ASSET_IN_USE",
        "This media asset is referenced by a published article and cannot be deleted. Remove the reference first.",
      );
    }

    const magazineCoverRef = await MagazineEdition.findOne({
      where: { coverMediaId: assetId },
      attributes: ["id"],
    });

    const magazineFileRef = await MagazineEdition.findOne({
      where: { fileMediaId: assetId },
      attributes: ["id"],
    });

    if (magazineCoverRef || magazineFileRef) {
      throw new ApiError(
        409,
        "ASSET_IN_USE",
        "This media asset is referenced by a magazine edition and cannot be deleted. Remove the reference first.",
      );
    }
  }

  const storage = getStorageAdapter();
  await storage.delete(asset.objectKey);
  await asset.destroy();
}

// ─── Safe detach ──────────────────────────────────────────────────────────────

/**
 * Delete a media asset from storage and the database only when it is no longer
 * referenced by any article or magazine edition.
 *
 * When an editorial record is deleted we want to avoid orphaned files, but we
 * must never remove a file that another published item still references. Any
 * error caused by an existing reference (or a missing asset) is swallowed so
 * the parent deletion can still complete.
 */
export async function deleteMediaAssetIfUnreferenced(
  assetId: string | null | undefined,
): Promise<void> {
  if (!assetId) {
    return;
  }

  try {
    // force: false keeps the in-use safety guard intact.
    await deleteMediaAsset(assetId);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === "ASSET_IN_USE" || error.code === "NOT_FOUND")
    ) {
      return;
    }
    throw error;
  }
}

// ─── Signed URL ───────────────────────────────────────────────────────────────

/**
 * Generate a short-lived signed URL for a private asset.
 * Returns null if the storage adapter cannot produce one.
 */
export async function getSignedUrl(
  assetId: string,
  expiresInSeconds = 900,
): Promise<string | null> {
  const asset = await MediaAsset.findByPk(assetId);

  if (!asset) {
    throw new ApiError(404, "NOT_FOUND", "Media asset not found.");
  }

  if (asset.visibility !== "private") {
    throw new ApiError(
      400,
      "NOT_PRIVATE",
      "Signed URLs are only available for private assets. Use the public URL for public assets.",
    );
  }

  const storage = getStorageAdapter();
  return storage.getSignedUrl(asset.objectKey, expiresInSeconds);
}

// ─── Public URL helper ────────────────────────────────────────────────────────

/**
 * Return the stable public URL stored on the asset record, or null.
 */
export function getPublicUrl(asset: MediaAsset): string | null {
  return resolvePublicMediaUrl(asset);
}

// ─── List (admin) ─────────────────────────────────────────────────────────────

export interface ListMediaOptions {
  limit?: number;
  offset?: number;
  kind?: MediaKind;
  uploadedById?: string;
}

export async function listMediaAssets(options: ListMediaOptions = {}): Promise<{
  assets: MediaAsset[];
  total: number;
}> {
  const where: Record<string, unknown> = {};

  if (options.kind) {
    where.kind = options.kind;
  }

  if (options.uploadedById) {
    where.uploadedById = options.uploadedById;
  }

  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);

  const { count, rows } = await MediaAsset.findAndCountAll({
    where,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  return { assets: rows, total: count };
}
