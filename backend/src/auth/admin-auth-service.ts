import { Op } from "sequelize";
import { env } from "../config/env.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { AdminPasswordResetToken } from "../models/admin-password-reset-token.js";
import { AdminSession } from "../models/admin-session.js";
import { AdminUser } from "../models/admin-user.js";
import { Role } from "../models/role.js";
import { recordAuditEvent } from "./audit-service.js";
import {
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from "./password.js";
import type { PublicAdminUser } from "./types.js";
import { createOpaqueToken, hashToken } from "./tokens.js";
import {
  displayNameSchema,
  emailSchema,
  normalizeEmail,
  parseInput,
  passwordSchema,
} from "./validation.js";

const SESSION_TTL_MS = env.AUTH_SESSION_TTL_MINUTES * 60_000;
const RESET_TOKEN_TTL_MS = env.AUTH_RESET_TOKEN_TTL_MINUTES * 60_000;

const invalidCredentials = () =>
  new ApiError(
    401,
    "INVALID_CREDENTIALS",
    "The email address or password is incorrect.",
  );

const invalidResetToken = () =>
  new ApiError(
    400,
    "INVALID_RESET_TOKEN",
    "The password reset token is invalid or has expired.",
  );

export interface LoginResult {
  user: AdminUser;
  rawSessionToken: string;
  rawCsrfToken: string;
  expiresAt: Date;
}

export interface PasswordResetRequest {
  rawToken: string;
  expiresAt: Date;
}

export function serializeAdminUser(user: AdminUser): PublicAdminUser {
  if (!user.role) {
    throw new Error("Administrator role was not loaded");
  }

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    profileImageUrl: (user as any).profileImageUrl ?? null,
    role: {
      id: user.role.id,
      name: user.role.name,
    },
  };
}

export async function loginAdmin(
  emailInput: string,
  password: string,
  requestId: string,
): Promise<LoginResult> {
  const email = normalizeEmail(emailInput);
  const user = await AdminUser.findOne({
    where: { email },
    include: [{ model: Role, as: "role", required: true }],
  });

  if (!user) {
    await verifyDummyPassword(password);
    throw invalidCredentials();
  }

  const passwordMatches = await verifyPassword(user.passwordHash, password);

  if (!passwordMatches || !user.isActive || !user.role) {
    throw invalidCredentials();
  }

  const rawSessionToken = createOpaqueToken();
  const rawCsrfToken = createOpaqueToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  const sequelize = getSequelize();

  await sequelize.transaction(async (transaction) => {
    await AdminSession.destroy({
      where: {
        adminUserId: user.id,
        [Op.or]: [
          { expiresAt: { [Op.lte]: now } },
          { revokedAt: { [Op.ne]: null } },
        ],
      },
      transaction,
    });

    await AdminSession.create(
      {
        adminUserId: user.id,
        tokenHash: hashToken(rawSessionToken),
        csrfTokenHash: hashToken(rawCsrfToken),
        expiresAt,
        revokedAt: null,
      },
      { transaction },
    );

    await user.update({ lastLoginAt: now }, { transaction });
    await recordAuditEvent({
      actorId: user.id,
      action: "auth.login_succeeded",
      entityType: "admin_user",
      entityId: user.id,
      requestId,
      transaction,
    });
  });

  return { user, rawSessionToken, rawCsrfToken, expiresAt };
}

export async function findSessionByToken(
  rawSessionToken: string,
): Promise<AdminSession | null> {
  const session = await AdminSession.findOne({
    where: {
      tokenHash: hashToken(rawSessionToken),
      revokedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: AdminUser,
        as: "adminUser",
        required: true,
        attributes: { exclude: ["passwordHash"] },
        include: [{ model: Role, as: "role", required: true }],
      },
    ],
  });

  if (!session?.adminUser?.isActive || !session.adminUser.role) {
    return null;
  }

  return session;
}

export async function rotateCsrfToken(
  session: AdminSession,
): Promise<string> {
  const rawCsrfToken = createOpaqueToken();

  await session.update({ csrfTokenHash: hashToken(rawCsrfToken) });

  return rawCsrfToken;
}

export async function revokeSession(
  session: AdminSession,
  actorId: string,
  requestId: string,
): Promise<void> {
  const now = new Date();

  await getSequelize().transaction(async (transaction) => {
    await session.update({ revokedAt: now }, { transaction });

    await recordAuditEvent({
      actorId,
      action: "auth.logout",
      entityType: "admin_session",
      entityId: session.id,
      requestId,
      transaction,
    });
  });
}

export async function revokeAllSessions(
  adminUserId: string,
  actorId: string,
  requestId: string,
): Promise<number> {
  const now = new Date();
  const sequelize = getSequelize();

  return sequelize.transaction(async (transaction) => {
    const [revokedCount] = await AdminSession.update(
      { revokedAt: now },
      {
        where: {
          adminUserId,
          revokedAt: null,
        },
        transaction,
      },
    );

    await recordAuditEvent({
      actorId,
      action: "auth.all_sessions_revoked",
      entityType: "admin_user",
      entityId: adminUserId,
      metadata: { revokedSessions: revokedCount },
      requestId,
      transaction,
    });

    return revokedCount;
  });
}

export async function requestPasswordReset(
  emailInput: string,
  requestId: string,
): Promise<PasswordResetRequest | null> {
  const email = normalizeEmail(emailInput);
  const user = await AdminUser.findOne({ where: { email, isActive: true } });

  if (!user) {
    return null;
  }

  const rawToken = createOpaqueToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  const now = new Date();
  const sequelize = getSequelize();

  await sequelize.transaction(async (transaction) => {
    await AdminPasswordResetToken.update(
      { usedAt: now },
      {
        where: { adminUserId: user.id, usedAt: null },
        transaction,
      },
    );

    await AdminPasswordResetToken.create(
      {
        adminUserId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt,
        usedAt: null,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: null,
      action: "auth.password_reset_requested",
      entityType: "admin_user",
      entityId: user.id,
      requestId,
      transaction,
    });
  });

  return { rawToken, expiresAt };
}

export async function resetPassword(
  rawToken: string,
  newPassword: string,
  requestId: string,
): Promise<void> {
  const tokenHash = hashToken(rawToken);
  const candidate = await AdminPasswordResetToken.findOne({
    where: { tokenHash },
    include: [
      {
        model: AdminUser,
        as: "adminUser",
        required: true,
      },
    ],
  });

  if (
    !candidate?.adminUser?.isActive ||
    candidate.usedAt ||
    candidate.expiresAt.getTime() <= Date.now()
  ) {
    throw invalidResetToken();
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();
  const sequelize = getSequelize();

  await sequelize.transaction(async (transaction) => {
    const lockedToken = await AdminPasswordResetToken.findOne({
      where: { id: candidate.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (
      !lockedToken ||
      lockedToken.usedAt ||
      lockedToken.expiresAt.getTime() <= now.getTime()
    ) {
      throw invalidResetToken();
    }

    const user = await AdminUser.findOne({
      where: { id: lockedToken.adminUserId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!user?.isActive) {
      throw invalidResetToken();
    }

    await AdminPasswordResetToken.update(
      { usedAt: now },
      {
        where: { adminUserId: user.id, usedAt: null },
        transaction,
      },
    );

    await user.update({ passwordHash }, { transaction });

    const [revokedCount] = await AdminSession.update(
      { revokedAt: now },
      {
        where: { adminUserId: user.id, revokedAt: null },
        transaction,
      },
    );

    await recordAuditEvent({
      actorId: user.id,
      action: "auth.password_reset_completed",
      entityType: "admin_user",
      entityId: user.id,
      metadata: { revokedSessions: revokedCount },
      requestId,
      transaction,
    });
  });
}

export async function createInitialAdministrator(input: {
  email: string;
  displayName: string;
  password: string;
}): Promise<AdminUser> {
  const email = normalizeEmail(
    parseInput(emailSchema, input.email, "Enter a valid email address."),
  );
  const displayName = parseInput(
    displayNameSchema,
    input.displayName,
    "Enter a display name.",
  );
  parseInput(
    passwordSchema,
    input.password,
    "Password must be between 12 and 128 characters.",
  );
  const passwordHash = await hashPassword(input.password);
  const sequelize = getSequelize();

  return sequelize.transaction(async (transaction) => {
    await sequelize.query(
      "SELECT pg_advisory_xact_lock(hashtext($1))",
      {
        bind: ["the-middle-belt-voice:initial-administrator"],
        transaction,
      },
    );

    const role = await Role.findOne({
      where: { name: "administrator" },
      transaction,
    });

    if (!role) {
      throw new Error(
        "The administrator role is unavailable. Apply database migrations first.",
      );
    }

    const existingAdministrators = await AdminUser.count({
      where: { roleId: role.id },
      transaction,
    });

    if (existingAdministrators > 0) {
      throw new ApiError(
        409,
        "ADMINISTRATOR_ALREADY_EXISTS",
        "An administrator account already exists.",
      );
    }

    const user = await AdminUser.create(
      {
        email,
        passwordHash,
        displayName,
        roleId: role.id,
        isActive: true,
        lastLoginAt: null,
      },
      { transaction },
    );

    user.role = role;

    await recordAuditEvent({
      actorId: user.id,
      action: "staff.initial_administrator_created",
      entityType: "admin_user",
      entityId: user.id,
      metadata: { role: role.name },
      transaction,
    });

    return user;
  });
}
