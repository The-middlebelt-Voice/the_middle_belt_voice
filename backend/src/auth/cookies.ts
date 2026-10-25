import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "mbv_admin_session";
export const CSRF_COOKIE_NAME = "mbv_admin_csrf";

function baseCookieOptions(): CookieOptions {
  const sameSite = env.AUTH_COOKIE_SAMESITE;

  return {
    path: "/",
    sameSite,
    secure: env.NODE_ENV === "production" || sameSite === "none",
  };
}

export function setSessionCookie(
  response: Response,
  token: string,
  maxAge: number,
): void {
  response.cookie(SESSION_COOKIE_NAME, token, {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge,
  });
}

export function setCsrfCookie(
  response: Response,
  token: string,
  maxAge: number,
): void {
  response.cookie(CSRF_COOKIE_NAME, token, {
    ...baseCookieOptions(),
    httpOnly: false,
    maxAge,
  });
}

export function clearAuthCookies(response: Response): void {
  const options = baseCookieOptions();

  response.clearCookie(SESSION_COOKIE_NAME, {
    ...options,
    httpOnly: true,
  });
  response.clearCookie(CSRF_COOKIE_NAME, {
    ...options,
    httpOnly: false,
  });
}
