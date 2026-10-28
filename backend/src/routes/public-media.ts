/**
 * Public media serving route.
 */

import { Router } from "express";
import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { ApiError } from "../errors/api-error.js";
import { Readable } from "node:stream";
import { createReadStream, existsSync } from "node:fs";
import { join } from "node:path";

function buildS3Client() {
  return new S3Client({
    ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
    region: env.S3_REGION ?? "us-east-1",
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: env.S3_ACCESS_KEY_ID,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY,
          }
        : undefined,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
  });
}

function guessContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".avif")) return "image/avif";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function getRequestHost(request: any): string | null {
  const host = request.headers?.host || (typeof request.get === "function" ? request.get("host") : undefined);
  if (!host || typeof host !== "string") return null;
  const h = host.split(":")[0];
  return h || null;
}

export function createPublicMediaRouter(): Router {
  const router = Router();

  router.get(/.*/, async (request, response, next) => {
    const objectKey = decodeURIComponent(request.path.replace(/^\//, ""));
    if (!objectKey) {
      next(new ApiError(404, "NOT_FOUND", "Not found"));
      return;
    }

    // Never redirect to own origin or to /api/media/...
    if (env.MEDIA_PUBLIC_BASE_URL) {
  const base = new URL(env.MEDIA_PUBLIC_BASE_URL);
  const selfRedirect =
    base.host === request.get("host") || base.pathname.startsWith(`${env.API_PREFIX}/media`);

  if (!selfRedirect) {
    const target = `${base.origin}${base.pathname.replace(/\/$/, "")}/${objectKey}`;
    return response.redirect(302, target);
  }
      try {
        const baseUrl = env.MEDIA_PUBLIC_BASE_URL.replace(/\/$/, "");
        const baseHost = new URL(baseUrl).hostname;
        const reqHost = getRequestHost(request);
        if (reqHost && baseHost === reqHost) {
          // fall through to S3 streaming - do not redirect
        } else if (baseUrl.includes("/api/media")) {
          // fall through to S3 streaming - do not redirect
        } else {
          const target = `${baseUrl}/${objectKey}`;
          response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          return response.redirect(302, target);
        }
      } catch {
        // fall through
      }
    } else {
      // no base URL configured
    }

    // Prefer S3 if configured
    if (env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY) {
      const client = buildS3Client();
      try {
        const head = await client.send(
          new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey }),
        );
        const contentType =
          head.ContentType || guessContentType(objectKey);
        const contentLength = head.ContentLength;
        response.setHeader("Content-Type", contentType);
        if (contentLength !== undefined) {
          response.setHeader("Content-Length", String(contentLength));
        }
        response.setHeader(
          "Cache-Control",
          "public, max-age=31536000, immutable",
        );
        response.setHeader("Accept-Ranges", "bytes");

        const getRes = await client.send(
          new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey }),
        );
        const body = getRes.Body;
        if (body instanceof Readable) {
          body.on("error", (err) => {
            logger.error({ err, objectKey }, "S3 media stream error");
            if (!response.headersSent) {
              next(err);
            } else {
              response.destroy(err);
            }
          });
          body.pipe(response);
          return;
        }
        response.status(200).end();
        return;
      } catch (error: any) {
        if (error?.name === "NoSuchKey" || error?.$metadata?.httpStatusCode === 404) {
          next(new ApiError(404, "NOT_FOUND", "Not found"));
          return;
        }
        if (error?.name === "NotFound") {
          next(new ApiError(404, "NOT_FOUND", "Not found"));
          return;
        }
        logger.error(
          { err: error, objectKey, bucket: env.S3_BUCKET },
          "S3 media fetch failed",
        );
        if (env.NODE_ENV === "production") {
          next(new ApiError(502, "STORAGE_ERROR", "Unable to retrieve media"));
          return;
        }
      }
    }

    // Local disk fallback (dev/test only)
    if (env.NODE_ENV !== "production") {
      const localPath = join(process.cwd(), "storage", objectKey);
      if (existsSync(localPath)) {
        response.setHeader("Content-Type", guessContentType(objectKey));
        response.setHeader("Cache-Control", "public, max-age=86400");
        const stream = createReadStream(localPath);
        stream.on("error", (err) => {
          logger.error({ err, objectKey }, "Local media stream error");
          if (!response.headersSent) {
            next(err);
          } else {
            response.destroy(err);
          }
        });
        stream.pipe(response);
        return;
      }
    }

    const err = new ApiError(404, "NOT_FOUND", "Not found");
    if (typeof (response as any).status === "function") {
      try {
        response.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
        return;
      } catch {
        // ignore
      }
    }
    next(err);
  });

  return router;
}
