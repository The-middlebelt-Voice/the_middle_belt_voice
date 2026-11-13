import type { MagazineEdition } from "../models/magazine-edition.js";
import type { MediaAsset } from "../models/media-asset.js";
import { resolvePublicMediaUrl } from "../media/public-url.js";

function serializeAdminMedia(media: MediaAsset | null | undefined) {
  if (!media) {
    return null;
  }

  return {
    id: media.id,
    originalName: media.originalName,
    mimeType: media.mimeType,
    kind: media.kind,
    visibility: media.visibility,
    width: media.width,
    height: media.height,
    // Only public assets ever expose a URL. Private files keep their
    // short-lived signed URL flow untouched.
    publicUrl: resolvePublicMediaUrl(media),
  };
}

function serializePublicMedia(media: MediaAsset | null | undefined) {
  if (!media || media.visibility !== "public") {
    return null;
  }

  return {
    id: media.id,
    mimeType: media.mimeType,
    kind: media.kind,
    width: media.width,
    height: media.height,
    publicUrl: resolvePublicMediaUrl(media),
  };
}

export function serializeAdminMagazine(magazine: MagazineEdition) {
  return {
    id: magazine.id,
    title: magazine.title,
    slug: magazine.slug,
    editionNumber: magazine.editionNumber,
    description: magazine.description,
    status: magazine.status,
    coverMedia: serializeAdminMedia(magazine.coverMedia),
    fileMedia: serializeAdminMedia(magazine.fileMedia),
    downloadEnabled: magazine.downloadEnabled,
    publishedAt: magazine.publishedAt,
    createdBy: magazine.createdBy
      ? {
          id: magazine.createdBy.id,
          displayName: magazine.createdBy.displayName,
        }
      : null,
    createdAt: magazine.createdAt,
    updatedAt: magazine.updatedAt,
  };
}

export function serializePublicMagazine(magazine: MagazineEdition) {
  return {
    id: magazine.id,
    title: magazine.title,
    slug: magazine.slug,
    editionNumber: magazine.editionNumber,
    description: magazine.description,
    coverMedia: serializePublicMedia(magazine.coverMedia),
    fileMedia: serializePublicMedia(magazine.fileMedia),
    downloadEnabled: magazine.downloadEnabled,
    publishedAt: magazine.publishedAt,
    updatedAt: magazine.updatedAt,
  };
}
