import { z } from "zod";

const authorNameSchema = z.string().trim().min(1).max(120);

const commentBodySchema = z
  .string()
  .max(5000)
  .transform((value) =>
    value
      .replace(/\r\n?/g, "\n")
      .split("")
      .filter((character) => {
        const code = character.charCodeAt(0);
        return code === 10 || code >= 32;
      })
      .join("")
      .trim(),
  )
  .pipe(z.string().min(1).max(5000));

const pageSchema = z.coerce.number().int().min(1).max(10_000);
const limitSchema = z.coerce.number().int().min(1).max(50);

export const articleInteractionQuerySchema = z.object({
  page: pageSchema.default(1),
  limit: limitSchema.default(10),
});

export const createCommentSchema = z
  .object({
    authorName: authorNameSchema,
    body: commentBodySchema,
    website: z.string().max(200).optional().default(""),
  })
  .strict();

export const commentIdParamsSchema = z.object({
  id: z.uuid(),
});

export const adminCommentListQuerySchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "spam"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const moderateCommentSchema = z
  .object({
    status: z.enum(["approved", "rejected", "spam"]),
    note: z
      .string()
      .trim()
      .max(500)
      .transform((value) => (value.length > 0 ? value : null))
      .nullable()
      .optional(),
  })
  .strict();
