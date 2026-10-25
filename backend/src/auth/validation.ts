import { z } from "zod";
import { ApiError } from "../errors/api-error.js";

export const emailSchema = z.string().trim().max(320).email();

export const loginPasswordSchema = z.string().min(1).max(128);

export const passwordSchema = z.string().min(12).max(128);

export const displayNameSchema = z.string().trim().min(1).max(120);

export function parseInput<T>(
  schema: z.ZodType<T>,
  value: unknown,
  message = "The request could not be validated.",
): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", message);
  }

  return result.data;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
