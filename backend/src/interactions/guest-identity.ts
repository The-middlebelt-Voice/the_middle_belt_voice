import type { CookieOptions, Request, Response } from "express";
import { Op, UniqueConstraintError } from "sequelize";
import { createOpaqueToken, hashToken } from "../auth/tokens.js";
import { env } from "../config/env.js";
import { Guest } from "../models/guest.js";

export const GUEST_COOKIE_NAME = "mbv_guest";
export const GUEST_COOKIE_MAX_AGE_MS = 180 * 24 * 60 * 60_000;
export const GUEST_VISITOR_HEADER = "x-mbv-visitor";

const MAX_COOKIE_TOKEN_LENGTH = 256;
const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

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

function readVisitorHash(request: Request): string | null {
  const raw = request.headers[GUEST_VISITOR_HEADER];
  const value = Array.isArray(raw) ? raw[0] : raw;

  if (typeof value !== "string" || !VISITOR_ID_PATTERN.test(value.trim())) {
    return null;
  }

  return hashToken(value.trim()).slice(0, 64);
}

async function findGuestByToken(token: string): Promise<Guest | null> {
  return Guest.findOne({
    where: {
      tokenHash: hashToken(token),
      expiresAt: { [Op.gt]: new Date() },
    },
  });
}

async function findGuestByVisitorHash(
  visitorHash: string,
): Promise<Guest | null> {
  return Guest.findOne({
    where: {
      visitorHash,
      expiresAt: { [Op.gt]: new Date() },
    },
  });
}

function issueGuestCookie(response: Response, token: string): void {
  response.cookie(GUEST_COOKIE_NAME, token, {
    ...cookieOptions(),
    httpOnly: true,
    maxAge: GUEST_COOKIE_MAX_AGE_MS,
  });
}

/**
 * Resolves the guest for a request without creating one.
 *
 * The httpOnly cookie identifies refreshes and the browser-local visitor id
 * identifies sibling tabs that were opened before the cookie was issued.
 */
export async function findRequestGuest(
  request: Request,
): Promise<Guest | null> {
  const token = readGuestToken(request);

  if (token) {
    const guest = await findGuestByToken(token);

    if (guest) {
      return guest;
    }
  }

  const visitorHash = readVisitorHash(request);

  if (!visitorHash) {
    return null;
  }

  return findGuestByVisitorHash(visitorHash);
}

export async function getOrCreateRequestGuest(
  request: Request,
  response: Response,
): Promise<Guest> {
  const existingToken = readGuestToken(request);
  const visitorHash = readVisitorHash(request);

  if (existingToken) {
    const existingGuest = await findGuestByToken(existingToken);

    if (existingGuest) {
      if (visitorHash && !existingGuest.visitorHash) {
        try {
          await existingGuest.update({ visitorHash, lastSeenAt: new Date() });
        } catch (error) {
          if (!(error instanceof UniqueConstraintError)) {
            throw error;
          }
        }
      } else {
        await existingGuest.update({ lastSeenAt: new Date() });
      }

      return existingGuest;
    }
  }

  if (visitorHash) {
    const visitorGuest = await findGuestByVisitorHash(visitorHash);

    if (visitorGuest) {
      await visitorGuest.update({ lastSeenAt: new Date() });
      return visitorGuest;
    }
  }

  const token = createOpaqueToken();

  try {
    const guest = await Guest.create({
      tokenHash: hashToken(token),
      visitorHash,
      expiresAt: new Date(Date.now() + GUEST_COOKIE_MAX_AGE_MS),
      lastSeenAt: new Date(),
    });

    issueGuestCookie(response, token);
    return guest;
  } catch (error) {
    if (!(error instanceof UniqueConstraintError) || !visitorHash) {
      throw error;
    }

    const guest = await findGuestByVisitorHash(visitorHash);

    if (!guest) {
      throw error;
    }

    return guest;
  }
}
