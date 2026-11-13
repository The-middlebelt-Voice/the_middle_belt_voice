/**
 * Storage adapter for media assets.
 *
 * Supports two backends:
 *   - S3-compatible object storage (AWS S3, Cloudflare R2, MinIO, etc.)
 *     when S3_BUCKET is configured in the environment.
 *   - Local disk storage under `<cwd>/storage/` for development/testing
 *     when S3_BUCKET is not configured.
 *
 * Neither the access key nor the secret is ever logged or exposed to clients.
 */

import { createHash, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, statSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl as awsGetSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, resolveCorsOrigins } from "../config/env.js";
import { logger } from "../config/logger.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PutObjectOptions {
  /** Raw file bytes as a Buffer or Readable stream. */
  body: Buffer | Readable;
  /** MIME type, used as Content-Type on S3 and served by the local fallback. */
  contentType: string;
  /** SHA-256 hex checksum of the file body (pre-computed by the caller). */
  checksumSha256: string;
}

/** A readable object returned by {@link StorageAdapter.read}. */
export interface ReadableObject {
  /** Stream of the object bytes. */
  stream: Readable;
  /** Total size in bytes when the backend reports it. */
  contentLength: number | null;
  /** Stored content type when the backend reports it. */
  contentType: string | null;
}

export interface StorageAdapter {
  /** Upload a file and return its final object key. */
  put(objectKey: string, options: PutObjectOptions): Promise<void>;
  /** Permanently delete an object. Resolves even if the object does not exist. */
  delete(objectKey: string): Promise<void>;
  /**
   * Open a read stream for an object.
   * Throws when the object does not exist.
   */
  read(objectKey: string): Promise<ReadableObject>;
  /**
   * Build a short-lived signed URL for a private file.
   * Expires in `expiresInSeconds` (default 900 = 15 min).
   * Returns null when the backend cannot produce a signed URL.
   */
  getSignedUrl(
    objectKey: string,
    expiresInSeconds?: number,
  ): Promise<string | null>;
  /**
   * Build the stable public URL for a publicly-accessible file.
   * Returns null when the backend cannot produce a public URL.
   */
  getPublicUrl(objectKey: string): string | null;
  /** The storage provider name stored in media_assets.storage_provider. */
  readonly providerName: string;
  /** The bucket / container name stored in media_assets.bucket. */
  readonly bucketName: string | null;
}

// ─── Object key generation ────────────────────────────────────────────────────

/**
 * Generate a safe, unpredictable object key from an original filename.
 * Format: <prefix>/<random-hex>/<sanitized-original-name>
 * The prefix groups objects by media kind (images, documents, other).
 */
export function generateObjectKey(
  originalName: string,
  kind: "image" | "document" | "other",
): string {
  const prefix =
    kind === "image" ? "images" : kind === "document" ? "documents" : "other";
  const random = randomBytes(16).toString("hex");
  // Strip path separators and null bytes from the original filename to avoid
  // directory traversal. Replace runs of unsafe chars with a hyphen.
  const safe = originalName
    .replace(/[^\w\-.]/g, "-")
    .replace(/-{2,}/g, "-")
    .toLowerCase()
    .slice(0, 80);
  return `${prefix}/${random}/${safe}`;
}

/**
 * Compute the SHA-256 hex digest of a Buffer.
 */
export function computeChecksum(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

// ─── S3 adapter ───────────────────────────────────────────────────────────────

class S3StorageAdapter implements StorageAdapter {
  private readonly client: S3Client;
  readonly providerName = "s3";
  readonly bucketName: string;
  private readonly publicBaseUrl: string | null;

  constructor() {
    if (!env.S3_BUCKET) {
      throw new Error("S3StorageAdapter requires S3_BUCKET to be configured");
    }

    this.bucketName = env.S3_BUCKET;
    this.publicBaseUrl = env.MEDIA_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? null;

    this.client = new S3Client({
      ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
      region: env.S3_REGION ?? "us-east-1",
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
        secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
      },
      // Disable path-style addressing by default (most providers prefer
      // virtual-hosted style). Enable for MinIO / some S3-compatible services.
      forcePathStyle: Boolean(env.S3_ENDPOINT),
    });
  }

  async put(objectKey: string, options: PutObjectOptions): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
        Body: options.body,
        ContentType: options.contentType,
        ChecksumSHA256: Buffer.from(options.checksumSha256, "hex").toString(
          "base64",
        ),
      }),
    );
  }

  async delete(objectKey: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: objectKey,
        }),
      );
    } catch (error) {
      // Log but do not rethrow — the record cleanup must still proceed even if
      // the object was already removed or never existed.
      logger.warn({ objectKey, err: error }, "S3 delete failed; ignoring");
    }
  }

  async read(objectKey: string): Promise<ReadableObject> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucketName, Key: objectKey }),
    );

    const body = response.Body;

    if (!(body instanceof Readable)) {
      throw new Error("The stored object could not be read.");
    }

    return {
      stream: body,
      contentLength: response.ContentLength ?? null,
      contentType: response.ContentType ?? null,
    };
  }

  async getSignedUrl(
    objectKey: string,
    expiresInSeconds = 900,
  ): Promise<string | null> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
      });
      return await awsGetSignedUrl(this.client, command, {
        expiresIn: expiresInSeconds,
      });
    } catch (error) {
      logger.warn({ objectKey, err: error }, "Failed to generate signed URL");
      return null;
    }
  }

  getPublicUrl(objectKey: string): string | null {
    if (!this.publicBaseUrl) {
      return null;
    }
    return `${this.publicBaseUrl}/${objectKey}`;
  }
}

// ─── Local disk adapter ───────────────────────────────────────────────────────

/**
 * Local disk storage for development environments where S3 is not configured.
 * Files are stored under `<process.cwd()>/storage/` and served by the
 * Express API under `/api/media/<objectKey>`.
 *
 * This adapter is never used in production (the env validator requires S3
 * credentials in production when uploads are enabled).
 */
class LocalDiskStorageAdapter implements StorageAdapter {
  readonly providerName = "local";
  readonly bucketName: string | null = null;
  private readonly baseDir: string;
  private readonly publicBaseUrl: string;

  constructor() {
    this.baseDir = join(process.cwd(), "storage");
    // Default local public base URL — files are served by the Express app.
    const apiBase =
      resolveCorsOrigins(env)[0]?.replace(/\/$/, "") ??
      "http://localhost:4000";
    this.publicBaseUrl =
      (env.MEDIA_PUBLIC_BASE_URL?.replace(/\/$/, "")) ??
      `${apiBase.replace(/:3000$/, ":4000")}/api/media`;
  }

  private filePath(objectKey: string): string {
    // Guard against path traversal: objectKey must not contain ".."
    if (objectKey.includes("..")) {
      throw new Error("Invalid object key");
    }
    return join(this.baseDir, objectKey);
  }

  async put(objectKey: string, options: PutObjectOptions): Promise<void> {
    const filePath = this.filePath(objectKey);
    const dir = filePath.substring(0, filePath.lastIndexOf("/"));
    await mkdir(dir, { recursive: true });

    if (Buffer.isBuffer(options.body)) {
      const { writeFile } = await import("node:fs/promises");
      await writeFile(filePath, options.body);
    } else {
      await pipeline(options.body, createWriteStream(filePath));
    }
  }

  async delete(objectKey: string): Promise<void> {
    try {
      await rm(this.filePath(objectKey), { force: true });
    } catch (error) {
      logger.warn({ objectKey, err: error }, "Local delete failed; ignoring");
    }
  }

  async read(objectKey: string): Promise<ReadableObject> {
    const filePath = this.filePath(objectKey);

    if (!existsSync(filePath)) {
      throw new Error("The stored object could not be read.");
    }

    return {
      stream: createReadStream(filePath),
      contentLength: statSync(filePath).size,
      contentType: null,
    };
  }

  async getSignedUrl(
    objectKey: string,
    _expiresInSeconds = 900,
  ): Promise<string | null> {
    // Local adapter has no signing capability; return the public URL with a
    // mock token so private file flows degrade gracefully in development.
    const token = randomBytes(8).toString("hex");
    return `${this.getPublicUrl(objectKey)}?dev-token=${token}`;
  }

  getPublicUrl(objectKey: string): string | null {
    return `${this.publicBaseUrl}/${objectKey}`;
  }
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let _adapter: StorageAdapter | undefined;

/**
 * Returns the singleton storage adapter.
 * Uses S3 when configured. In production, S3 must be configured (enforced at
 * startup via env validation). In development/test, falls back to local disk.
 * Call this lazily (not at module load time) so tests can inject their own
 * adapter before the first call.
 */
export function getStorageAdapter(): StorageAdapter {
  if (_adapter) {
    return _adapter;
  }

  if (env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY) {
    logger.info(
      { storage: "s3", bucket: env.S3_BUCKET, region: env.S3_REGION ?? env.S3_ENDPOINT },
      "Storage driver active",
    );
    _adapter = new S3StorageAdapter();
  } else if (env.NODE_ENV === "production") {
    throw new Error(
      "S3 storage is required in production. Set S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, and S3_REGION (or S3_ENDPOINT).",
    );
  } else {
    logger.info(
      { storage: "local", bucket: null, region: null },
      "Storage driver active",
    );
    _adapter = new LocalDiskStorageAdapter();
  }

  return _adapter;
}

/**
 * Override the storage adapter (for testing).
 */
export function setStorageAdapter(adapter: StorageAdapter): void {
  _adapter = adapter;
}
