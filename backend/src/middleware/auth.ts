import type { Request, RequestHandler } from "express";
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  clearAuthCookies,
} from "../auth/cookies.js";
import type { Permission } from "../auth/permissions.js";
import { getPermissionsForRole } from "../auth/permissions.js";
import { findSessionByToken } from "../auth/admin-auth-service.js";
import type { AuthenticatedAdmin } from "../auth/types.js";
import { tokenHashMatches, tokensMatch } from "../auth/tokens.js";
import { ApiError } from "../errors/api-error.js";

const MAX_TOKEN_LENGTH = 256;

function readCookie(request: Request, name: string): string | undefined {
  const value = request.cookies?.[name] as unknown;

  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_TOKEN_LENGTH
  ) {
    return undefined;
  }

  return value;
}

export function getAuthContext(request: Request): AuthenticatedAdmin {
  if (!request.auth) {
    throw new ApiError(
      401,
      "AUTHENTICATION_REQUIRED",
      "Authentication is required.",
    );
  }

  return request.auth;
}

export const requireAuth: RequestHandler = async (
  request,
  response,
  next,
) => {
  const rawSessionToken = readCookie(request, SESSION_COOKIE_NAME);

  if (!rawSessionToken) {
    clearAuthCookies(response);
    next(
      new ApiError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required.",
      ),
    );
    return;
  }

  const session = await findSessionByToken(rawSessionToken);

  if (!session?.adminUser?.role) {
    clearAuthCookies(response);
    next(
      new ApiError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required.",
      ),
    );
    return;
  }

  request.auth = {
    session,
    user: session.adminUser,
    role: session.adminUser.role,
    permissions: getPermissionsForRole(session.adminUser.role.name),
  };

  next();
};

export const requireCsrf: RequestHandler = (request, _response, next) => {
  const auth = getAuthContext(request);
  const headerToken = request.get("X-CSRF-Token");
  const cookieToken = readCookie(request, CSRF_COOKIE_NAME);

  if (
    !headerToken ||
    !cookieToken ||
    !tokensMatch(headerToken, cookieToken) ||
    !tokenHashMatches(headerToken, auth.session.csrfTokenHash)
  ) {
    next(
      new ApiError(
        403,
        "INVALID_CSRF_TOKEN",
        "The request could not be verified.",
      ),
    );
    return;
  }

  next();
};

export function requirePermission(permission: Permission): RequestHandler {
  return (request, _response, next) => {
    const auth = getAuthContext(request);

    if (!auth.permissions.includes(permission)) {
      next(
        new ApiError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action.",
        ),
      );
      return;
    }

    next();
  };
}

export const requireJsonBody: RequestHandler = (request, _response, next) => {
  if (!request.is("application/json")) {
    next(
      new ApiError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "This endpoint requires a JSON request body.",
      ),
    );
    return;
  }

  next();
};
