import { z } from "zod";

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

const titleSchema = z.string().trim().min(1).max(300);

export const createMagazineSchema = z
  .object({
    title: titleSchema,
    slug: slugSchema(320).optional(),
    editionNumber: nullableTextSchema(40),
    description: nullableTextSchema(10_000),
    coverMediaId: z.uuid().nullable().optional(),
    fileMediaId: z.uuid().nullable().optional(),
    downloadEnabled: z.boolean().optional(),
  })
  .strict();

export const updateMagazineSchema = z
  .object({
    title: titleSchema.optional(),
    slug: slugSchema(320).optional(),
    editionNumber: nullableTextSchema(40),
    description: nullableTextSchema(10_000),
    coverMediaId: z.uuid().nullable().optional(),
    fileMediaId: z.uuid().nullable().optional(),
    downloadEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one magazine field to update.",
  });

export const magazineIdParamsSchema = z.object({
  id: z.uuid(),
});

export const magazineSlugParamsSchema = z.object({
  slug: slugSchema(320),
});

export const magazineListQuerySchema = z.object({
  status: z
    .enum(["draft", "published", "archived"])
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

export const publicMagazineListQuerySchema = z.object({
  q: publicSearchQuerySchema,
  sort: z.enum(["newest", "oldest", "relevance"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(50),
});
