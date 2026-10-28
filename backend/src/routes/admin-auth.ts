import { Router } from "express";
import { z } from "zod";
import {
  loginAdmin,
  requestPasswordReset,
  resetPassword,
  revokeAllSessions,
  revokeSession,
  rotateCsrfToken,
  serializeAdminUser,
} from "../auth/admin-auth-service.js";
import {
  CSRF_COOKIE_NAME,
  clearAuthCookies,
  setCsrfCookie,
  setSessionCookie,
} from "../auth/cookies.js";
import { getPermissionsForRole } from "../auth/permissions.js";
import { tokenHashMatches } from "../auth/tokens.js";
import {
  emailSchema,
  loginPasswordSchema,
  parseInput,
  passwordSchema,
} from "../auth/validation.js";
import { sendPasswordResetEmail } from "../email/service.js";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
  requireJsonBody,
} from "../middleware/auth.js";
import {
  createLoginRateLimiter,
  createPasswordRecoveryRateLimiter,
  createPasswordResetRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";

const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

const resetPasswordSchema = z.object({
  token: z.string().min(20).max(256),
  password: passwordSchema,
});

const genericRecoveryMessage =
  "If an administrative account exists, a password reset link has been sent to its email address.";

export interface AdminAuthRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

export function createAdminAuthRouter(
  options: AdminAuthRouterOptions = {},
): Router {
  const router = Router();
  const loginLimiter = createLoginRateLimiter(
    options.rateLimitStoreFactory,
  );
  const recoveryLimiter = createPasswordRecoveryRateLimiter(
    options.rateLimitStoreFactory,
  );
  const resetLimiter = createPasswordResetRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/login",
    loginLimiter,
    requireJsonBody,
    async (request, response) => {
      const input = parseInput(loginSchema, request.body);
      const result = await loginAdmin(
        input.email,
        input.password,
        String(String(request.id)),
      );
      const maxAge = Math.max(
        0,
        result.expiresAt.getTime() - Date.now(),
      );

      setSessionCookie(response, result.rawSessionToken, maxAge);
      setCsrfCookie(response, result.rawCsrfToken, maxAge);

      response.status(200).json({
        data: {
          user: serializeAdminUser(result.user),
          permissions: getPermissionsForRole(result.user.role?.name ?? ""),
          csrfToken: result.rawCsrfToken,
        },
      });
    },
  );

  router.post(
    "/logout",
    requireAuth,
    requireCsrf,
    async (request, response) => {
      const auth = getAuthContext(request);

      await revokeSession(auth.session, auth.user.id, String(request.id));
      clearAuthCookies(response);
      response.status(204).end();
    },
  );

  router.post(
    "/logout-all",
    requireAuth,
    requireCsrf,
    async (request, response) => {
      const auth = getAuthContext(request);

      await revokeAllSessions(auth.user.id, auth.user.id, String(request.id));
      clearAuthCookies(response);
      response.status(204).end();
    },
  );

  router.get("/me", requireAuth, async (request, response) => {
    const auth = getAuthContext(request);
    const existingCsrfToken = request.cookies?.[CSRF_COOKIE_NAME] as
      | unknown
      | undefined;
    let csrfToken =
      typeof existingCsrfToken === "string"
        ? existingCsrfToken
        : undefined;

    if (
      !csrfToken ||
      !tokenHashMatches(csrfToken, auth.session.csrfTokenHash)
    ) {
      csrfToken = await rotateCsrfToken(auth.session);
      const maxAge = Math.max(
        0,
        auth.session.expiresAt.getTime() - Date.now(),
      );
      setCsrfCookie(response, csrfToken, maxAge);
    }

    response.status(200).json({
      data: {
        user: serializeAdminUser(auth.user),
        permissions: auth.permissions,
        csrfToken,
      },
    });
  });

  router.patch(
    "/me",
    requireAuth,
    requireCsrf,
    requireJsonBody,
    async (request, response) => {
      const auth = getAuthContext(request);
      const schema = z
        .object({
          displayName: z.string().trim().min(1).max(160).optional(),
          email: z.string().email().optional(),
          profileImageUrl: z.string().url().nullable().optional(),
        })
        .strict();
      const input = parseInput(schema, request.body);

      const { AdminUser: AdminUserM } = await import("../models/admin-user.js");
      const { Role: RoleM } = await import("../models/role.js");
      const user = await AdminUserM.findByPk(auth.user.id, {
        include: [{ model: RoleM, as: "role" }],
      });
      if (!user) {
        response.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } });
        return;
      }
      if (input.displayName !== undefined) user.displayName = input.displayName;
      if (input.email !== undefined) user.email = input.email.toLowerCase();
      if (input.profileImageUrl !== undefined) {
        (user as any).profileImageUrl = input.profileImageUrl;
      }
      await user.save();

      response.status(200).json({
        data: {
          user: serializeAdminUser(user),
          permissions: auth.permissions,
          csrfToken:
            typeof request.cookies?.[CSRF_COOKIE_NAME] === "string"
              ? (request.cookies[CSRF_COOKIE_NAME] as string)
              : undefined,
        },
      });
    },
  );

  router.post(
    "/password/change",
    requireAuth,
    requireCsrf,
    requireJsonBody,
    async (request, response) => {
      const auth = getAuthContext(request);
      const schema = z
        .object({
          currentPassword: z.string().min(1),
          newPassword: z.string().min(8),
        })
        .strict();
      const input = parseInput(schema, request.body);

      const { AdminUser } = await import("../models/admin-user.js");
      const { verifyPassword, hashPassword } = await import("../auth/password.js");
      const { AdminUser: AdminUserM2 } = await import("../models/admin-user.js");
      const user = await AdminUserM2.findByPk(auth.user.id);
      if (!user) {
        response.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } });
        return;
      }
      const valid = await verifyPassword(input.currentPassword, user.passwordHash);
      if (!valid) {
        response.status(400).json({ error: { code: "INVALID_PASSWORD", message: "Current password is incorrect" } });
        return;
      }
      const passwordHash = await hashPassword(input.newPassword);
      user.passwordHash = passwordHash;
      await user.save();

      response.status(200).json({ data: { message: "Password updated successfully" } });
    },
  );

  router.post(
    "/password/forgot",
    recoveryLimiter,
    requireJsonBody,
    async (request, response) => {
      const input = parseInput(forgotPasswordSchema, request.body);

      const reset = await requestPasswordReset(input.email, String(request.id));

      if (reset) {
        // Deliberately not awaited: a slow or failing mail server must not
        // change the response or its timing, which would reveal whether the
        // account exists. Failures are logged inside sendPasswordResetEmail.
        void sendPasswordResetEmail(
          input.email,
          reset.rawToken,
          reset.expiresAt,
        ).catch(() => undefined);
      }

      // Always the same generic response, whether or not an account exists.
      response.status(202).json({
        data: {
          message: genericRecoveryMessage,
        },
      });
    },
  );

  router.post(
    "/password/reset",
    resetLimiter,
    requireJsonBody,
    async (request, response) => {
      const input = parseInput(resetPasswordSchema, request.body);

      await resetPassword(input.token, input.password, String(request.id));

      response.status(200).json({
        data: {
          message:
            "Password reset successfully. Sign in with your new password.",
        },
      });
    },
  );

  return router;
}