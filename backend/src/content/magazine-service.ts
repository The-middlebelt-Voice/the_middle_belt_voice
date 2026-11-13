import "../models/index.js";
import {
  literal,
  Op,
  type Includeable,
  type Order,
  type Transaction,
  type WhereOptions,
} from "sequelize";
import type { z } from "zod";
import { recordAuditEvent } from "../auth/audit-service.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { AdminUser } from "../models/admin-user.js";
import { MagazineEdition } from "../models/magazine-edition.js";
import { MediaAsset } from "../models/media-asset.js";
import {
  deleteMediaAssetIfUnreferenced,
} from "../media/media-service.js";
import {
  revalidateSafely,
  type ContentRevalidator,
} from "./revalidation.js";
import { createSlug } from "./text.js";
import {
  createMagazineSchema,
  updateMagazineSchema,
} from "./magazine-validation.js";

export type CreateMagazineInput = z.infer<typeof createMagazineSchema>;
export type UpdateMagazineInput = z.infer<typeof updateMagazineSchema>;

export interface MagazineServiceOptions {
  revalidator?: ContentRevalidator;
}

interface MagazineWriteOptions extends MagazineServiceOptions {
  actorId: string;
  requestId?: string;
}

export interface AdminMagazineListQuery {
  status?: string;
  limit: number;
  offset: number;
}

export type PublicMagazineSort = "newest" | "oldest" | "relevance";

export interface PublicMagazineListQuery {
  q?: string;
  sort?: PublicMagazineSort;
  page: number;
  limit: number;
}

export interface PublicMagazineListResult {
  magazines: MagazineEdition[];
  total: number;
  sort: PublicMagazineSort;
}

const adminMagazineIncludes: Includeable[] = [
  {
    model: MediaAsset,
    as: "coverMedia",
    required: false,
  },
  {
    model: MediaAsset,
    as: "fileMedia",
    required: false,
  },
  {
    model: AdminUser,
    as: "createdBy",
    required: false,
    attributes: ["id", "displayName"],
  },
];

const publicMagazineIncludes: Includeable[] = [
  {
    model: MediaAsset,
    as: "coverMedia",
    required: false,
  },
  {
    model: MediaAsset,
    as: "fileMedia",
    required: false,
  },
];

const MAGAZINE_SEARCH_VECTOR_SQL = `(
  setweight(to_tsvector('english', coalesce("MagazineEdition"."title", '')), 'A') ||
  setweight(to_tsvector('english', coalesce("MagazineEdition"."edition_number", '')), 'B') ||
  setweight(to_tsvector('english', coalesce("MagazineEdition"."description", '')), 'C')
)`;

function resolvePublicMagazineSort(
  query: PublicMagazineListQuery,
): PublicMagazineSort {
  if (query.sort === "relevance") {
    return query.q ? "relevance" : "newest";
  }

  return query.sort ?? (query.q ? "relevance" : "newest");
}

function buildPublicMagazineWhere(
  query: PublicMagazineListQuery,
): WhereOptions<MagazineEdition>[] {
  const conditions: WhereOptions<MagazineEdition>[] = [
    {
      status: "published",
      publishedAt: { [Op.lte]: new Date() },
    },
  ];

  if (query.q) {
    const escapedQuery = getSequelize().escape(query.q);

    conditions.push(
      literal(
        `${MAGAZINE_SEARCH_VECTOR_SQL} @@ websearch_to_tsquery('english', ${escapedQuery})`,
      ),
    );
  }

  return conditions;
}

function buildPublicMagazineOrder(
  query: PublicMagazineListQuery,
  sort: PublicMagazineSort,
): Order {
  const order: Order = [];

  if (sort === "relevance" && query.q) {
    const escapedQuery = getSequelize().escape(query.q);

    order.push([
      literal(
        `ts_rank(${MAGAZINE_SEARCH_VECTOR_SQL}, websearch_to_tsquery('english', ${escapedQuery}))`,
      ),
      "DESC",
    ]);
  }

  if (sort === "oldest") {
    order.push(["publishedAt", "ASC"], ["id", "ASC"]);
  } else {
    order.push(["publishedAt", "DESC"], ["id", "DESC"]);
  }

  return order;
}

function magazineRevalidationTags(
  magazineId: string | undefined,
): string[] {
  const tags = ["magazines"];
  if (magazineId) {
    tags.push(`magazine:${magazineId}`);
  }
  return tags;
}

async function loadAdminMagazine(id: string): Promise<MagazineEdition> {
  const magazine = await MagazineEdition.findByPk(id, {
    include: adminMagazineIncludes,
  });

  if (!magazine) {
    throw new ApiError(
      404,
      "MAGAZINE_NOT_FOUND",
      "The requested magazine edition was not found.",
    );
  }

  return magazine;
}

async function findLockedMagazine(
  id: string,
  transaction: Transaction,
): Promise<MagazineEdition> {
  const magazine = await MagazineEdition.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!magazine) {
    throw new ApiError(
      404,
      "MAGAZINE_NOT_FOUND",
      "The requested magazine edition was not found.",
    );
  }

  return magazine;
}

async function assertMagazineSlugAvailable(
  slug: string,
  transaction: Transaction,
  excludeId?: string,
): Promise<void> {
  const existing = await MagazineEdition.findOne({
    where: {
      slug,
      ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
    },
    transaction,
    paranoid: false,
  });

  if (existing) {
    throw new ApiError(
      409,
      "MAGAZINE_SLUG_EXISTS",
      "A magazine edition with this URL slug already exists.",
    );
  }
}

async function assertMediaExists(
  mediaId: string,
  transaction: Transaction,
): Promise<MediaAsset> {
  const media = await MediaAsset.findByPk(mediaId, { transaction });

  if (!media) {
    throw new ApiError(
      400,
      "INVALID_MEDIA",
      "Select a valid media asset.",
    );
  }

  return media;
}

/**
 * Assert that the referenced media asset can be used for the given slot.
 *
 * The cover photo must be an image (JPEG, PNG or WebP) and the edition file
 * must be a PDF document. This keeps a PDF from being used as a cover and an
 * image from being used as the readable edition file.
 */
async function assertMediaKind(
  mediaId: string,
  expectedKind: "image" | "document",
  label: string,
  transaction: Transaction,
): Promise<MediaAsset> {
  const media = await assertMediaExists(mediaId, transaction);

  if (media.kind !== expectedKind) {
    throw new ApiError(
      400,
      "INVALID_MEDIA",
      expectedKind === "image"
        ? `The ${label} must be an image (JPEG, PNG or WebP).`
        : `The ${label} must be a PDF document.`,
    );
  }

  return media;
}

export async function listAdminMagazines(
  query: AdminMagazineListQuery,
): Promise<{ magazines: MagazineEdition[]; total: number }> {
  const where = query.status ? { status: query.status } : undefined;

  const { rows, count } = await MagazineEdition.findAndCountAll({
    where,
    include: adminMagazineIncludes,
    order: [
      ["updatedAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: query.limit,
    offset: query.offset,
    distinct: true,
  });

  return { magazines: rows, total: count };
}

export async function getAdminMagazine(
  id: string,
): Promise<MagazineEdition> {
  return loadAdminMagazine(id);
}

export async function createMagazine(
  input: CreateMagazineInput,
  options: MagazineWriteOptions,
): Promise<MagazineEdition> {
  const sequelize = getSequelize();
  const slug = input.slug ?? createSlug(input.title, "magazine", 320);

  const created = await sequelize.transaction(async (transaction) => {
    await assertMagazineSlugAvailable(slug, transaction);

    if (input.coverMediaId) {
      await assertMediaKind(
        input.coverMediaId,
        "image",
        "magazine cover photo",
        transaction,
      );
    }

    if (input.fileMediaId) {
      await assertMediaKind(
        input.fileMediaId,
        "document",
        "magazine file",
        transaction,
      );
    }

    const magazine = await MagazineEdition.create(
      {
        title: input.title,
        slug,
        editionNumber: input.editionNumber ?? null,
        description: input.description ?? null,
        status: "draft",
        coverMediaId: input.coverMediaId ?? null,
        fileMediaId: input.fileMediaId ?? null,
        downloadEnabled: input.downloadEnabled ?? false,
        createdById: options.actorId,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.created",
      entityType: "magazine",
      entityId: magazine.id,
      metadata: {
        title: magazine.title,
        slug: magazine.slug,
        status: magazine.status,
      },
      requestId: options.requestId,
      transaction,
    });

    return magazine;
  });

  return loadAdminMagazine(created.id);
}

export async function updateMagazine(
  id: string,
  input: UpdateMagazineInput,
  options: MagazineWriteOptions,
): Promise<MagazineEdition> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const magazine = await findLockedMagazine(id, transaction);

    if (magazine.status === "archived") {
      throw new ApiError(
        409,
        "MAGAZINE_ARCHIVED",
        "Restore the magazine from the archive before editing it.",
      );
    }

    const changedFields: string[] = [];

    if (input.slug !== undefined && input.slug !== magazine.slug) {
      await assertMagazineSlugAvailable(input.slug, transaction, id);
      magazine.slug = input.slug;
      changedFields.push("slug");
    }

    if (input.title !== undefined && input.title !== magazine.title) {
      magazine.title = input.title;
      changedFields.push("title");
    }

    if (
      input.editionNumber !== undefined &&
      input.editionNumber !== magazine.editionNumber
    ) {
      magazine.editionNumber = input.editionNumber;
      changedFields.push("editionNumber");
    }

    if (
      input.description !== undefined &&
      input.description !== magazine.description
    ) {
      magazine.description = input.description;
      changedFields.push("description");
    }

    if (
      input.coverMediaId !== undefined &&
      input.coverMediaId !== magazine.coverMediaId
    ) {
      if (input.coverMediaId) {
        await assertMediaKind(
          input.coverMediaId,
          "image",
          "magazine cover photo",
          transaction,
        );
      }
      magazine.coverMediaId = input.coverMediaId;
      changedFields.push("coverMediaId");
    }

    if (
      input.fileMediaId !== undefined &&
      input.fileMediaId !== magazine.fileMediaId
    ) {
      if (input.fileMediaId) {
        await assertMediaKind(
          input.fileMediaId,
          "document",
          "magazine file",
          transaction,
        );
      }
      magazine.fileMediaId = input.fileMediaId;
      changedFields.push("fileMediaId");
    }

    if (
      input.downloadEnabled !== undefined &&
      input.downloadEnabled !== magazine.downloadEnabled
    ) {
      magazine.downloadEnabled = input.downloadEnabled;
      changedFields.push("downloadEnabled");
    }

    if (changedFields.length === 0) {
      return { magazineId: magazine.id, changed: false };
    }

    if (magazine.changed()) {
      await magazine.save({ transaction });
    } else {
      magazine.setDataValue("updatedAt", new Date());
      await magazine.save({ transaction });
    }

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.updated",
      entityType: "magazine",
      entityId: magazine.id,
      metadata: {
        fields: changedFields,
        status: magazine.status,
        slug: magazine.slug,
      },
      requestId: options.requestId,
      transaction,
    });

    return { magazineId: magazine.id, changed: true };
  });

  if (!result.changed) {
    return loadAdminMagazine(result.magazineId);
  }

  const magazine = await loadAdminMagazine(result.magazineId);

  await revalidateSafely(
    options.revalidator,
    magazineRevalidationTags(magazine.id),
    options.requestId,
  );

  return magazine;
}

export async function publishMagazine(
  id: string,
  options: MagazineWriteOptions,
): Promise<MagazineEdition> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const magazine = await findLockedMagazine(id, transaction);

    if (magazine.status === "published") {
      throw new ApiError(
        409,
        "MAGAZINE_ALREADY_PUBLISHED",
        "The magazine edition is already published.",
      );
    }

    if (magazine.status === "archived") {
      throw new ApiError(
        409,
        "MAGAZINE_ARCHIVED",
        "Restore the magazine from the archive before publishing it.",
      );
    }

    if (!magazine.fileMediaId) {
      throw new ApiError(
        409,
        "MAGAZINE_NOT_READY",
        "Attach a magazine file before publishing.",
      );
    }

    const previousStatus = magazine.status;
    const publishedAt = new Date();
    magazine.status = "published";
    magazine.publishedAt = publishedAt;
    await magazine.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.published",
      entityType: "magazine",
      entityId: magazine.id,
      metadata: {
        previousStatus,
        status: magazine.status,
        publishedAt: publishedAt.toISOString(),
      },
      requestId: options.requestId,
      transaction,
    });

    return { magazineId: magazine.id };
  });

  const magazine = await loadAdminMagazine(result.magazineId);

  await revalidateSafely(
    options.revalidator,
    magazineRevalidationTags(magazine.id),
    options.requestId,
  );

  return magazine;
}

export async function archiveMagazine(
  id: string,
  options: MagazineWriteOptions,
): Promise<MagazineEdition> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const magazine = await findLockedMagazine(id, transaction);

    if (magazine.status === "archived") {
      return { magazineId: magazine.id, changed: false };
    }

    const previousStatus = magazine.status;
    magazine.status = "archived";
    magazine.publishedAt = null;
    await magazine.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.archived",
      entityType: "magazine",
      entityId: magazine.id,
      metadata: {
        previousStatus,
        status: magazine.status,
      },
      requestId: options.requestId,
      transaction,
    });

    return { magazineId: magazine.id, changed: true };
  });

  if (result.changed) {
    await revalidateSafely(
      options.revalidator,
      magazineRevalidationTags(result.magazineId),
      options.requestId,
    );
  }

  return loadAdminMagazine(result.magazineId);
}

export async function restoreMagazine(
  id: string,
  options: MagazineWriteOptions,
): Promise<MagazineEdition> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const magazine = await findLockedMagazine(id, transaction);

    if (magazine.status !== "archived") {
      throw new ApiError(
        409,
        "MAGAZINE_STATE_INVALID",
        "Only archived magazines can be restored.",
      );
    }

    const previousStatus = magazine.status;
    magazine.status = "draft";
    magazine.publishedAt = null;
    await magazine.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.restored",
      entityType: "magazine",
      entityId: magazine.id,
      metadata: {
        previousStatus,
        status: magazine.status,
      },
      requestId: options.requestId,
      transaction,
    });

    return { magazineId: magazine.id, changed: true };
  });

  if (result.changed) {
    await revalidateSafely(
      options.revalidator,
      magazineRevalidationTags(result.magazineId),
      options.requestId,
    );
  }

  return loadAdminMagazine(result.magazineId);
}

export async function deleteMagazine(
  id: string,
  options: MagazineWriteOptions,
): Promise<{ id: string }> {
  const sequelize = getSequelize();

  let coverMediaId: string | null = null;
  let fileMediaId: string | null = null;

  const result = await sequelize.transaction(async (transaction) => {
    const magazine = await findLockedMagazine(id, transaction);
    const magazineId = magazine.id;
    coverMediaId = magazine.coverMediaId ?? null;
    fileMediaId = magazine.fileMediaId ?? null;
    const snapshot = {
      title: magazine.title,
      slug: magazine.slug,
      previousStatus: magazine.status,
    };

    // Remove persisted analytics rows for this edition. The schema declares
    // ON DELETE CASCADE for both tables, but the rows are removed explicitly
    // so the deletion behaves identically on every database.
    await sequelize.query(
      `DELETE FROM "content_views" WHERE "magazine_id" = :magazineId`,
      { replacements: { magazineId }, transaction },
    );
    await sequelize.query(
      `DELETE FROM "content_shares" WHERE "magazine_id" = :magazineId`,
      { replacements: { magazineId }, transaction },
    );

    // force: true performs a hard delete. The model is paranoid, so a plain
    // destroy() would only set deleted_at and leave the edition (and its
    // slug) in place — which does not match "this cannot be undone".
    await magazine.destroy({ force: true, transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "magazine.deleted",
      entityType: "magazine",
      entityId: magazineId,
      metadata: snapshot,
      requestId: options.requestId,
      transaction,
    });

    return { magazineId };
  });

  await revalidateSafely(
    options.revalidator,
    magazineRevalidationTags(result.magazineId),
    options.requestId,
  );

  // Remove attached cover and file media from storage when no longer
  // referenced by any article or magazine. Shared files are intentionally
  // left in place so other content is not broken.
  await deleteMediaAssetIfUnreferenced(coverMediaId).catch(() => undefined);
  await deleteMediaAssetIfUnreferenced(fileMediaId).catch(() => undefined);

  return { id: result.magazineId };
}

// ── Public queries ────────────────────────────────────────────────────────────

export async function listPublicMagazines(
  query: PublicMagazineListQuery,
): Promise<PublicMagazineListResult> {
  const sort = resolvePublicMagazineSort(query);
  const { rows, count } = await MagazineEdition.findAndCountAll({
    where: { [Op.and]: buildPublicMagazineWhere(query) },
    include: publicMagazineIncludes,
    order: buildPublicMagazineOrder(query, sort),
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    distinct: true,
  });

  return {
    magazines: rows,
    total: count,
    sort,
  };
}

export async function getPublicMagazineBySlug(
  slug: string,
): Promise<MagazineEdition> {
  const magazine = await MagazineEdition.findOne({
    where: {
      slug,
      status: "published",
      publishedAt: { [Op.lte]: new Date() },
    },
    include: publicMagazineIncludes,
  });

  if (!magazine) {
    throw new ApiError(
      404,
      "MAGAZINE_NOT_FOUND",
      "The requested magazine edition was not found.",
    );
  }

  return magazine;
}
