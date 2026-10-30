import { getStorageAdapter } from "./storage.js";

const LOOPBACK_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
]);

interface PublicMediaSource {
  objectKey: string;
  visibility: string;
  publicUrl?: string | null;
}

function isUsablePublicUrl(value: string): boolean {
  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return false;
    }

    return !LOOPBACK_HOSTNAMES.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Return a public URL that browsers can actually load.
 *
 * Stored URLs created before the S3 migration may still point at a local
 * development host (for example `http://localhost:4000/api/media/...`). Those
 * records keep working because the URL is re-derived from the active storage
 * adapter. Valid stored URLs are returned unchanged, and private or unset
 * media never expose a URL.
 */
export function resolvePublicMediaUrl(
  media: PublicMediaSource,
): string | null {
  if (media.visibility !== "public") {
    return null;
  }

  const stored = media.publicUrl?.trim() || null;

  if (stored && isUsablePublicUrl(stored)) {
    return stored;
  }

  if (!stored) {
    return null;
  }

  try {
    return getStorageAdapter().getPublicUrl(media.objectKey) ?? null;
  } catch {
    return null;
  }
}
