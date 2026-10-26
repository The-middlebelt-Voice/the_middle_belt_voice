import type { CookieOptions, Request, Response } from "express";
import { Op } from "sequelize";
import { createOpaqueToken, hashToken } from "../auth/tokens.js";
import { env } from "../config/env.js";
import { Guest } from "../models/guest.js";

export const GUEST_COOKIE_NAME = "mbv_guest";
export const GUEST_COOKIE_MAX_AGE_MS = 180 * 24 * 60 * 60_000;

const MAX_COOKIE_TOKEN_LENGTH = 256;

function cookieOptions(): CookieOptions {
  const sameSite = env.AUTH_COOKIE_SAMESITE;

  return {
    path: "/",
    sameSite,
    secure: env.NODE_ENV === "production" || sameSite === "none",
  };
}

function readGuestToken(request: Request): string | undefined {
  const token = request.cookies?.[GUEST_COOKIE_NAME] as unknown;

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > MAX_COOKIE_TOKEN_LENGTH
  ) {
    return undefined;
  }

  return token;
}

async function findGuestByToken(token: string): Promise<Guest | null> {
  return Guest.findOne({
    where: {
      tokenHash: hashToken(token),
      expiresAt: { [Op.gt]: new Date() },
    },
  });
}

export async function findRequestGuest(
  request: Request,
): Promise<Guest | null> {
  const token = readGuestToken(request);

  if (!token) {
    return null;
  }

  return findGuestByToken(token);
}

export async function getOrCreateRequestGuest(
  request: Request,
  response: Response,
): Promise<Guest> {
  const existingToken = readGuestToken(request);

  if (existingToken) {
    const existingGuest = await findGuestByToken(existingToken);

    if (existingGuest) {
      await existingGuest.update({ lastSeenAt: new Date() });
      return existingGuest;
    }
  }

  const token = createOpaqueToken();
  const guest = await Guest.create({
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + GUEST_COOKIE_MAX_AGE_MS),
    lastSeenAt: new Date(),
  });

  response.cookie(GUEST_COOKIE_NAME, token, {
    ...cookieOptions(),
    httpOnly: true,
    maxAge: GUEST_COOKIE_MAX_AGE_MS,
  });

  return guest;
}
