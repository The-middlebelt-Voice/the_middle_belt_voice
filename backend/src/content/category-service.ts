import {
  col,
  fn,
  Op,
  where,
  type Transaction,
  type WhereOptions,
} from "sequelize";
import { recordAuditEvent } from "../auth/audit-service.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { Article } from "../models/article.js";
import { Category } from "../models/category.js";
import { createSlug, normalizeDisplayName } from "./text.js";
import {
  revalidateSafely,
  type ContentRevalidator,
} from "./revalidation.js";
import { EDITORIAL_CATEGORIES } from "./editorial-categories.js";

export interface CategoryServiceOptions {
  revalidator?: ContentRevalidator;
}

interface CategoryWriteOptions extends CategoryServiceOptions {
  actorId: string;
  requestId?: string;
}

export interface CreateCategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string | null;
  sortOrder?: number;
}

function categoryTag(categoryId: string): string {
  return `category:${categoryId}`;
}

function categoryRevalidationTags(categoryId: string): string[] {
  return ["categories", "articles", categoryTag(categoryId)];
}

async function findCategoryByName(
  name: string,
  transaction: Transaction,
  excludeId?: string,
): Promise<Category | null> {
  const conditions: WhereOptions<Category>[] = [
    where(fn("lower", col("name")), name.toLowerCase()),
  ];

  if (excludeId) {
    conditions.push({ id: { [Op.ne]: excludeId } });
  }

  return Category.findOne({
    where: { [Op.and]: conditions },
    transaction,
  });
}

async function assertUniqueCategoryName(
  name: string,
  transaction: Transaction,
  excludeId?: string,
): Promise<void> {
  const existing = await findCategoryByName(name, transaction, excludeId);

  if (existing) {
    throw new ApiError(
      409,
      "CATEGORY_NAME_EXISTS",
      "A category with this name already exists.",
    );
  }
}

async function assertUniqueCategorySlug(
  slug: string,
  transaction: Transaction,
  excludeId?: string,
): Promise<void> {
  const existing = await Category.findOne({
    where: {
      slug,
      ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
    },
    transaction,
  });

  if (existing) {
    throw new ApiError(
      409,
      "CATEGORY_SLUG_EXISTS",
      "A category with this URL slug already exists.",
    );
  }
}

export async function listAdminCategories(): Promise<Category[]> {
  return Category.findAll({
    order: [
      ["sortOrder", "ASC"],
      ["name", "ASC"],
    ],
  });
}

export async function getAdminCategory(id: string): Promise<Category> {
  const category = await Category.findByPk(id);

  if (!category) {
    throw new ApiError(
      404,
      "CATEGORY_NOT_FOUND",
      "The requested category was not found.",
    );
  }

  return category;
}

export async function createCategory(
  input: CreateCategoryInput,
  options: CategoryWriteOptions,
): Promise<Category> {
  const sequelize = getSequelize();
  const name = normalizeDisplayName(input.name);
  const slug = input.slug ?? createSlug(name, "category", 140);

  const category = await sequelize.transaction(async (transaction) => {
    await assertUniqueCategoryName(name, transaction);
    await assertUniqueCategorySlug(slug, transaction);

    let sortOrder = input.sortOrder;

    if (sortOrder === undefined) {
      const highest = await Category.max("sortOrder", { transaction });
      sortOrder = Number(highest ?? -10) + 10;
    }

    const created = await Category.create(
      {
        name,
        slug,
        description: input.description ?? null,
        sortOrder,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: options.actorId,
      action: "category.created",
      entityType: "category",
      entityId: created.id,
      metadata: {
        name: created.name,
        slug: created.slug,
        sortOrder: created.sortOrder,
      },
      requestId: options.requestId,
      transaction,
    });

    return created;
  });

  await revalidateSafely(
    options.revalidator,
    categoryRevalidationTags(category.id),
    options.requestId,
  );

  return category;
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  options: CategoryWriteOptions,
): Promise<Category> {
  const sequelize = getSequelize();

  const category = await sequelize.transaction(async (transaction) => {
    const existing = await Category.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!existing) {
      throw new ApiError(
        404,
        "CATEGORY_NOT_FOUND",
        "The requested category was not found.",
      );
    }

    const name =
      input.name === undefined
        ? existing.name
        : normalizeDisplayName(input.name);
    const slug = input.slug ?? existing.slug;

    if (name !== existing.name) {
      await assertUniqueCategoryName(name, transaction, id);
    }

    if (slug !== existing.slug) {
      await assertUniqueCategorySlug(slug, transaction, id);
    }

    const changedFields: string[] = [];

    if (name !== existing.name) {
      existing.name = name;
      changedFields.push("name");
    }

    if (slug !== existing.slug) {
      existing.slug = slug;
      changedFields.push("slug");
    }

    if (
      input.description !== undefined &&
      input.description !== existing.description
    ) {
      existing.description = input.description;
      changedFields.push("description");
    }

    if (
      input.sortOrder !== undefined &&
      input.sortOrder !== existing.sortOrder
    ) {
      existing.sortOrder = input.sortOrder;
      changedFields.push("sortOrder");
    }

    if (changedFields.length === 0) {
      return existing;
    }

    await existing.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "category.updated",
      entityType: "category",
      entityId: existing.id,
      metadata: {
        fields: changedFields,
        name: existing.name,
        slug: existing.slug,
      },
      requestId: options.requestId,
      transaction,
    });

    return existing;
  });

  await revalidateSafely(
    options.revalidator,
    categoryRevalidationTags(category.id),
    options.requestId,
  );

  return category;
}

export async function setCategoryActive(
  id: string,
  active: boolean,
  options: CategoryWriteOptions,
): Promise<Category> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const category = await Category.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!category) {
      throw new ApiError(
        404,
        "CATEGORY_NOT_FOUND",
        "The requested category was not found.",
      );
    }

    if (category.isActive === active) {
      return { category, changed: false };
    }

    if (!active) {
      const articleCount = await Article.count({
        where: {
          categoryId: id,
          status: { [Op.ne]: "archived" },
        },
        transaction,
      });

      if (articleCount > 0) {
        throw new ApiError(
          409,
          "CATEGORY_IN_USE",
          "Move or archive the category's articles before archiving this category.",
        );
      }
    }

    category.isActive = active;
    await category.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: active ? "category.restored" : "category.archived",
      entityType: "category",
      entityId: category.id,
      metadata: {
        name: category.name,
        slug: category.slug,
      },
      requestId: options.requestId,
      transaction,
    });

    return { category, changed: true };
  });

  if (result.changed) {
    await revalidateSafely(
      options.revalidator,
      categoryRevalidationTags(result.category.id),
      options.requestId,
    );
  }

  return result.category;
}

export async function reorderCategories(
  items: Array<{ id: string; sortOrder: number }>,
  options: CategoryWriteOptions,
): Promise<Category[]> {
  const sequelize = getSequelize();

  const categories = await sequelize.transaction(async (transaction) => {
    const ids = items.map((item) => item.id);
    const existing = await Category.findAll({
      where: { id: { [Op.in]: ids } },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (existing.length !== ids.length) {
      throw new ApiError(
        404,
        "CATEGORY_NOT_FOUND",
        "One or more categories were not found.",
      );
    }

    const byId = new Map(existing.map((category) => [category.id, category]));

    for (const item of items) {
      const category = byId.get(item.id);

      if (!category) {
        continue;
      }

      category.sortOrder = item.sortOrder;
      await category.save({ transaction });
    }

    await recordAuditEvent({
      actorId: options.actorId,
      action: "category.reordered",
      entityType: "category",
      metadata: {
        order: items.map((item) => ({
          id: item.id,
          sortOrder: item.sortOrder,
        })),
      },
      requestId: options.requestId,
      transaction,
    });

    return existing;
  });

  await revalidateSafely(
    options.revalidator,
    ["categories", "articles"],
    options.requestId,
  );

  return categories;
}

export async function listPublicCategories(): Promise<Category[]> {
  const categories = await Category.findAll({
    where: { isActive: true },
    order: [
      ["sortOrder", "ASC"],
      ["name", "ASC"],
    ],
  });
  return categories;
}

export async function getPublicCategory(slug: string): Promise<Category> {
  const category = await Category.findOne({
    where: { slug, isActive: true },
  });

  if (!category) {
    throw new ApiError(
      404,
      "CATEGORY_NOT_FOUND",
      "The requested category was not found.",
    );
  }

  return category;
}

export async function countPublishedArticlesByCategory(
  categoryIds: string[],
): Promise<Map<string, number>> {
  if (categoryIds.length === 0) {
    return new Map();
  }

  const rows = await Article.findAll({
    attributes: [
      "categoryId",
      [fn("count", col("id")), "count"],
    ],
    where: {
      categoryId: { [Op.in]: categoryIds },
      status: "published",
      archivedAt: null,
      publishedAt: { [Op.lte]: new Date() },
    },
    group: ["categoryId"],
    raw: true,
  });

  const counts = new Map<string, number>();

  for (const row of rows as unknown as Array<{
    categoryId: string;
    count: string;
  }>) {
    counts.set(row.categoryId, Number(row.count));
  }

  return counts;
}

export async function countPublishedArticlesForCategory(
  categoryId: string,
): Promise<number> {
  return Article.count({
    where: {
      categoryId,
      status: "published",
      archivedAt: null,
      publishedAt: { [Op.lte]: new Date() },
    },
  });
}
