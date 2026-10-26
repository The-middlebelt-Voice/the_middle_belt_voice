import { z } from "zod";

const titleSchema = z.string().trim().min(1).max(300);
const bodySchema = z.string().trim().min(1).max(500_000);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .regex(
      slugPattern,
      "Use lowercase letters, numbers, and single hyphens only.",
    );
}

function nullableTextSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value.length > 0 ? value : null))
    .nullable()
    .optional();
}

const optionalHttpUrlSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Use an http or https URL.",
    )
    .nullable()
    .optional(),
);

const tagsSchema = z
  .array(z.string().trim().min(1).max(80))
  .max(10, "An article can have at most 10 tags.");

const sourceReferenceSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    url: optionalHttpUrlSchema,
    publisher: nullableTextSchema(160),
  })
  .strict();

const sourceReferencesSchema = z
  .array(sourceReferenceSchema)
  .max(20, "An article can have at most 20 source references.");

const articleFieldSchemas = {
  title: titleSchema,
  slug: slugSchema(320).optional(),
  excerpt: nullableTextSchema(2_000),
  body: bodySchema,
  format: z.enum([
    "news",
    "feature",
    "opinion",
    "analysis",
    "interview",
    "sponsored",
  ]),
  categoryId: z.uuid(),
  byline: nullableTextSchema(160),
  tags: tagsSchema,
  featuredMediaId: z.uuid().nullable().optional(),
  editorialNotes: nullableTextSchema(20_000),
  sourceReferences: sourceReferencesSchema,
  seoTitle: nullableTextSchema(70),
  seoDescription: nullableTextSchema(180),
  canonicalUrl: optionalHttpUrlSchema,
};

export const createArticleSchema = z
  .object({
    ...articleFieldSchemas,
    tags: tagsSchema.default([]),
    sourceReferences: sourceReferencesSchema.default([]),
  })
  .strict();

export const updateArticleSchema = z
  .object({
    title: articleFieldSchemas.title.optional(),
    slug: articleFieldSchemas.slug,
    excerpt: articleFieldSchemas.excerpt,
    body: articleFieldSchemas.body.optional(),
    format: articleFieldSchemas.format.optional(),
    categoryId: articleFieldSchemas.categoryId.optional(),
    byline: articleFieldSchemas.byline,
    tags: articleFieldSchemas.tags.optional(),
    featuredMediaId: articleFieldSchemas.featuredMediaId,
    editorialNotes: articleFieldSchemas.editorialNotes,
    sourceReferences: articleFieldSchemas.sourceReferences.optional(),
    seoTitle: articleFieldSchemas.seoTitle,
    seoDescription: articleFieldSchemas.seoDescription,
    canonicalUrl: articleFieldSchemas.canonicalUrl,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one article field to update.",
  });

export const scheduleArticleSchema = z
  .object({
    scheduledFor: z.iso.datetime({ offset: true }),
  })
  .strict();

export const articleIdParamsSchema = z.object({
  id: z.uuid(),
});

export const articleSlugParamsSchema = z.object({
  slug: slugSchema(320),
});

export const articleListQuerySchema = z.object({
  status: z
    .enum(["draft", "review", "scheduled", "published", "archived"])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

const publicSearchQuerySchema = z
  .string()
  .trim()
  .max(120, "Search terms must be 120 characters or fewer.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const publicArticleListQuerySchema = z.object({
  q: publicSearchQuerySchema,
  category: slugSchema(140).optional(),
  tag: slugSchema(100).optional(),
  format: z
    .enum([
      "news",
      "feature",
      "opinion",
      "analysis",
      "interview",
      "sponsored",
    ])
    .optional(),
  sort: z.enum(["newest", "oldest", "relevance"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    slug: slugSchema(140).optional(),
    description: nullableTextSchema(2_000),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: slugSchema(140).optional(),
    description: nullableTextSchema(2_000),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one category field to update.",
  });

export const reorderCategoriesSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: z.uuid(),
            sortOrder: z.number().int().min(0).max(10_000),
          })
          .strict(),
      )
      .min(1)
      .max(200),
  })
  .strict()
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.id)).size === value.items.length,
    { message: "Each category can appear only once." },
  );

export const categoryIdParamsSchema = z.object({
  id: z.uuid(),
});

export const categorySlugParamsSchema = z.object({
  slug: slugSchema(140),
});
