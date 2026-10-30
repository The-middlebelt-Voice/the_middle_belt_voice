import { Op } from "sequelize";
import { env } from "../config/env.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { AdminPasswordResetToken } from "../models/admin-password-reset-token.js";
import { AdminInvitation } from "../models/admin-invitation.js";
import { AdminSession } from "../models/admin-session.js";
import { AdminUser } from "../models/admin-user.js";
import { Role } from "../models/role.js";
import { isEmailDeliveryConfigured } from "../email/adapter.js";
import { sendAdminInvitationEmail } from "../email/service.js";
import { recordAuditEvent } from "./audit-service.js";
import {
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from "./password.js";
import type { PublicAdminUser } from "./types.js";
import { createOpaqueToken, hashToken, tokenHashMatches } from "./tokens.js";
import {
  displayNameSchema,
  emailSchema,
  normalizeEmail,
  parseInput,
  passwordSchema,
} from "./validation.js";

const SESSION_TTL_MS = env.AUTH_SESSION_TTL_MINUTES * 60_000;
const RESET_TOKEN_TTL_MS = env.AUTH_RESET_TOKEN_TTL_MINUTES * 60_000;
const ADMIN_INVITATION_TTL_MS = 24 * 60 * 60_000;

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
    profileImageUrl: user.profileImageUrl ?? null,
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

function invalidInvitation(): ApiError {
  return new ApiError(
    400,
    "INVALID_INVITATION_TOKEN",
    "This invitation link is invalid or can no longer be used.",
  );
}

function assertUsableInvitation(
  invitation: AdminInvitation | null,
  rawToken: string,
  now = new Date(),
): asserts invitation is AdminInvitation {
  if (!invitation || !tokenHashMatches(rawToken, invitation.tokenHash)) {
    throw invalidInvitation();
  }
  if (invitation.acceptedAt) {
    throw new ApiError(409, "INVITATION_ALREADY_USED", "This invitation has already been used.");
  }
  if (invitation.revokedAt) {
    throw new ApiError(410, "INVITATION_REVOKED", "This invitation is no longer active.");
  }
  if (invitation.expiresAt.getTime() <= now.getTime()) {
    throw new ApiError(410, "INVITATION_EXPIRED", "This invitation has expired.");
  }
}

export interface AdminInvitationSummary {
  id: string;
  email: string;
  invitedBy: { id: string; displayName: string };
  createdAt: Date;
  expiresAt: Date;
}

export async function listAdminAccountsAndInvitations(): Promise<{
  administrators: Array<{
    id: string;
    email: string;
    displayName: string;
    isActive: boolean;
    createdAt: Date;
  }>;
  invitations: AdminInvitationSummary[];
}> {
  const now = new Date();
  const administratorRole = await Role.findOne({
    where: { name: "administrator" },
  });
  if (!administratorRole) {
    throw new Error("The administrator role is unavailable.");
  }

  const [users, invitations] = await Promise.all([
    AdminUser.findAll({
      where: { roleId: administratorRole.id },
      attributes: ["id", "email", "displayName", "isActive", "createdAt"],
      order: [["createdAt", "ASC"]],
    }),
    AdminInvitation.findAll({
      where: {
        acceptedAt: null,
        revokedAt: null,
        expiresAt: { [Op.gt]: now },
      },
      include: [{ model: AdminUser, as: "invitedBy", attributes: ["id", "displayName"] }],
      order: [["createdAt", "DESC"]],
    }),
  ]);

  return {
    administrators: users.map((user) => ({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isActive: user.isActive,
      createdAt: user.createdAt,
    })),
    invitations: invitations.flatMap((invitation) =>
      invitation.invitedBy
        ? [{
            id: invitation.id,
            email: invitation.email,
            invitedBy: {
              id: invitation.invitedBy.id,
              displayName: invitation.invitedBy.displayName,
            },
            createdAt: invitation.createdAt,
            expiresAt: invitation.expiresAt,
          }]
        : [],
    ),
  };
}

export async function createAdminInvitation(
  emailInput: string,
  inviter: AdminUser,
  requestId: string,
): Promise<AdminInvitationSummary> {
  const email = normalizeEmail(
    parseInput(emailSchema, emailInput, "Enter a valid email address."),
  );
  if (!isEmailDeliveryConfigured()) {
    throw new ApiError(
      503,
      "EMAIL_NOT_CONFIGURED",
      "Administrator invitations are unavailable because email delivery is not configured.",
    );
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + ADMIN_INVITATION_TTL_MS);
  const rawToken = createOpaqueToken();
  const sequelize = getSequelize();
  let invitation!: AdminInvitation;

  await sequelize.transaction(async (transaction) => {
    await sequelize.query("SELECT pg_advisory_xact_lock(hashtext($1))", {
      bind: [`the-middle-belt-voice:admin-invitation:${email}`],
      transaction,
    });

    const existingUser = await AdminUser.findOne({
      where: { email },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existingUser) {
      throw new ApiError(
        409,
        "ADMIN_ACCOUNT_EXISTS",
        "A staff account already exists for this email address.",
      );
    }

    const previousInvitations = await AdminInvitation.findAll({
      where: { email, acceptedAt: null, revokedAt: null },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (previousInvitations.some((item) => item.expiresAt.getTime() > now.getTime())) {
      throw new ApiError(
        409,
        "INVITATION_PENDING",
        "An active invitation already exists for this email address.",
      );
    }

    if (previousInvitations.length > 0) {
      await AdminInvitation.update(
        { revokedAt: now },
        {
          where: { id: previousInvitations.map((item) => item.id) },
          transaction,
        },
      );
    }

    invitation = await AdminInvitation.create(
      {
        email,
        tokenHash: hashToken(rawToken),
        invitedById: inviter.id,
        expiresAt,
        acceptedAt: null,
        revokedAt: null,
      },
      { transaction },
    );
    await recordAuditEvent({
      actorId: inviter.id,
      action: "staff.admin_invitation_created",
      entityType: "admin_invitation",
      entityId: invitation.id,
      metadata: { email },
      requestId,
      transaction,
    });
  });

  try {
    await sendAdminInvitationEmail(email, rawToken, inviter.displayName, expiresAt);
  } catch {
    await sequelize.transaction(async (transaction) => {
      await invitation.update({ revokedAt: new Date() }, { transaction });
      await recordAuditEvent({
        actorId: inviter.id,
        action: "staff.admin_invitation_email_failed",
        entityType: "admin_invitation",
        entityId: invitation.id,
        requestId,
        transaction,
      });
    });
    throw new ApiError(
      502,
      "INVITATION_EMAIL_FAILED",
      "The invitation email could not be sent. Please try again later.",
    );
  }

  return {
    id: invitation.id,
    email: invitation.email,
    invitedBy: { id: inviter.id, displayName: inviter.displayName },
    createdAt: invitation.createdAt,
    expiresAt: invitation.expiresAt,
  };
}

export async function validateAdminInvitation(rawToken: string): Promise<{
  email: string;
  expiresAt: Date;
}> {
  const tokenHash = hashToken(rawToken);
  const invitation = await AdminInvitation.findOne({ where: { tokenHash } });
  assertUsableInvitation(invitation, rawToken);
  return { email: invitation.email, expiresAt: invitation.expiresAt };
}

export async function acceptAdminInvitation(input: {
  token: string;
  displayName: string;
  password: string;
  confirmPassword: string;
  requestId: string;
}): Promise<void> {
  const rawToken = input.token;
  const tokenHash = hashToken(rawToken);
  const candidate = await AdminInvitation.findOne({ where: { tokenHash } });
  assertUsableInvitation(candidate, rawToken);
  const displayName = parseInput(
    displayNameSchema,
    input.displayName,
    "Enter your name.",
  );
  parseInput(
    passwordSchema,
    input.password,
    "Password must be between 12 and 128 characters.",
  );
  if (input.password !== input.confirmPassword) {
    throw new ApiError(400, "PASSWORD_MISMATCH", "The passwords do not match.");
  }
  const passwordHash = await hashPassword(input.password);
  const sequelize = getSequelize();
  const now = new Date();

  await sequelize.transaction(async (transaction) => {
    const invitation = await AdminInvitation.findByPk(candidate.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    assertUsableInvitation(invitation, rawToken, now);

    const existingUser = await AdminUser.findOne({
      where: { email: invitation.email },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existingUser) {
      throw new ApiError(
        409,
        "ADMIN_ACCOUNT_EXISTS",
        "A staff account already exists for this email address.",
      );
    }

    const administratorRole = await Role.findOne({
      where: { name: "administrator" },
      transaction,
      lock: transaction.LOCK.SHARE,
    });
    if (!administratorRole) {
      throw new Error("The administrator role is unavailable.");
    }

    const user = await AdminUser.create(
      {
        email: invitation.email,
        displayName,
        passwordHash,
        roleId: administratorRole.id,
        isActive: true,
        lastLoginAt: null,
      },
      { transaction },
    );
    await invitation.update({ acceptedAt: now }, { transaction });
    await recordAuditEvent({
      actorId: null,
      action: "staff.admin_invitation_accepted",
      entityType: "admin_user",
      entityId: user.id,
      metadata: { invitationId: invitation.id, invitedById: invitation.invitedById },
      requestId: input.requestId,
      transaction,
    });
  });
}
