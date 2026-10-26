import { z } from "zod";
import { emailSchema } from "../auth/validation.js";

export const CONVERSATION_STATUSES = [
  "open",
  "awaiting_response",
  "closed",
] as const;

const messageBodySchema = z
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

export const createConversationSchema = z
  .object({
    subject: z.string().trim().min(3).max(200),
    contactName: z.string().trim().min(1).max(120),
    contactEmail: emailSchema,
    message: messageBodySchema,
    website: z.string().max(200).optional().default(""),
  })
  .strict();

export const guestMessageSchema = z
  .object({
    body: messageBodySchema,
    website: z.string().max(200).optional().default(""),
  })
  .strict();

export const conversationIdParamsSchema = z.object({
  id: z.uuid(),
});

export const adminConversationListQuerySchema = z.object({
  status: z.enum(CONVERSATION_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const adminReplySchema = z
  .object({
    body: messageBodySchema,
  })
  .strict();

export const conversationStatusSchema = z
  .object({
    status: z.enum(CONVERSATION_STATUSES),
  })
  .strict();
