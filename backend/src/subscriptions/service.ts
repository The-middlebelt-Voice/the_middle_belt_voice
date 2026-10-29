import "../models/index.js";
import { Op } from "sequelize";
import { recordAuditEvent } from "../auth/audit-service.js";
import { createOpaqueToken, hashToken } from "../auth/tokens.js";
import { normalizeEmail } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import { Category } from "../models/category.js";
import { EmailSubscription } from "../models/email-subscription.js";
import { EmailSuppression } from "../models/email-suppression.js";
import { SubscriptionCategory } from "../models/subscription-category.js";
import { SubscriptionToken } from "../models/subscription-token.js";
import type { SubscriptionTokenPurpose } from "../models/subscription-token.js";

// ─── TTLs ─────────────────────────────────────────────────────────────────────

/** Verification link is valid for 48 hours. */
const VERIFY_TOKEN_TTL_MS = 48 * 60 * 60_000;

/** Manage-preferences link is valid for 7 days. */
const MANAGE_TOKEN_TTL_MS = 7 * 24 * 60 * 60_000;

/** Unsubscribe link is valid for 90 days. */
const UNSUBSCRIBE_TOKEN_TTL_MS = 90 * 24 * 60 * 60_000;

function tokenTtlMs(purpose: SubscriptionTokenPurpose): number {
  switch (purpose) {
    case "verify_email":
      return VERIFY_TOKEN_TTL_MS;
    case "manage_preferences":
      return MANAGE_TOKEN_TTL_MS;
    case "unsubscribe":
      return UNSUBSCRIBE_TOKEN_TTL_MS;
  }
}

// ─── Serializers ──────────────────────────────────────────────────────────────

export function serializeSubscription(
  subscription: EmailSubscription,
  categoryIds: string[] = [],
) {
  return {
    id: subscription.id,
    status: subscription.status,
    categoryIds,
    verifiedAt: subscription.verifiedAt?.toISOString() ?? null,
    createdAt: subscription.createdAt.toISOString(),
  };
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

async function recordSubscriptionEvent(
  action: string,
  subscription: EmailSubscription,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    await recordAuditEvent({
      actorId: null,
      action,
      entityType: "email_subscription",
      entityId: subscription.id,
      metadata,
    });
  } catch {
    // Subscription flows must not fail because audit persistence failed.
  }
}

function tokenNotFound(purpose: SubscriptionTokenPurpose): ApiError {
  const label =
    purpose === "verify_email"
      ? "Verification"
      : purpose === "manage_preferences"
        ? "Preference management"
        : "Unsubscribe";

  return new ApiError(
    404,
    "TOKEN_NOT_FOUND",
    `${label} link is invalid, already used, or has expired. Please request a new one.`,
  );
}

async function isEmailSuppressed(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const record = await EmailSuppression.findOne({
    where: { email: normalized },
    attributes: ["id"],
  });
  return record !== null;
}

/**
 * Creates a single-use token for the given subscription and purpose.
 * Returns the raw (unhashed) token — the caller is responsible for delivering
 * it to the subscriber and never logging or storing it.
 */
async function createSubscriptionToken(
  subscriptionId: string,
  purpose: SubscriptionTokenPurpose,
): Promise<string> {
  const rawToken = createOpaqueToken();
  const expiresAt = new Date(Date.now() + tokenTtlMs(purpose));

  await SubscriptionToken.create({
    subscriptionId,
    tokenHash: hashToken(rawToken),
    purpose,
    expiresAt,
    usedAt: null,
  });

  return rawToken;
}

/**
 * Looks up and validates a token. Returns the token record and its subscription.
 * Throws 404 if the token is invalid, expired, or already used.
 */
async function consumeToken(
  rawToken: string,
  purpose: SubscriptionTokenPurpose,
): Promise<{ token: SubscriptionToken; subscription: EmailSubscription }> {
  const tokenHash = hashToken(rawToken);

  const token = await SubscriptionToken.findOne({
    where: {
      tokenHash,
      purpose,
      usedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: EmailSubscription,
        as: "subscription",
        required: true,
      },
    ],
  });

  if (!token?.subscription) {
    throw tokenNotFound(purpose);
  }

  return { token, subscription: token.subscription };
}

/**
 * Marks a token as used in-place (does not start a new transaction).
 */
async function markTokenUsed(token: SubscriptionToken): Promise<void> {
  await token.update({ usedAt: new Date() });
}

// ─── Public service functions ─────────────────────────────────────────────────

export interface SubscribeInput {
  email: string;
  categoryIds: string[];
}

export interface SubscribeResult {
  subscription: EmailSubscription;
  /**
   * The raw verification token. In production this must be emailed to the
   * subscriber and never returned in the HTTP response. During development
   * (NODE_ENV !== 'production') the route includes it in the response so the
   * flow can be tested without a real email provider.
   */
  verificationToken: string;
  isNewSubscription: boolean;
}

/**
 * Creates or re-activates a subscription.
 *
 * Rules:
 * - If the email is suppressed, return a generic success response (no-op) to
 *   avoid disclosing suppression status.
 * - If an active subscription exists, issue a new manage-preferences token.
 * - If a pending subscription exists, re-issue the verification token.
 * - If no subscription exists, create one and issue a verification token.
 */
export async function subscribe(input: SubscribeInput): Promise<SubscribeResult> {
  const email = normalizeEmail(input.email);

  // Validate that the requested categories exist and are active.
  const categories = await Category.findAll({
    where: {
      id: { [Op.in]: input.categoryIds },
      isActive: true,
    },
    attributes: ["id"],
  });

  const validCategoryIds = categories.map((c) => c.id);

  if (validCategoryIds.length === 0) {
    throw new ApiError(
      422,
      "INVALID_CATEGORIES",
      "None of the selected categories are available. Please choose from the active categories.",
    );
  }

  // Suppression check — silently succeed to avoid email enumeration.
  if (await isEmailSuppressed(email)) {
    // Create a fake subscription-like object so the caller can return a
    // generic success response without revealing suppression.
    const fakeSubscription = EmailSubscription.build({
      id: "00000000-0000-0000-0000-000000000000",
      email,
      status: "pending",
      consentAt: new Date(),
      verifiedAt: null,
      unsubscribedAt: null,
      source: null,
    });
    return {
      subscription: fakeSubscription,
      verificationToken: createOpaqueToken(), // never used
      isNewSubscription: false,
    };
  }

  const existing = await EmailSubscription.findOne({ where: { email } });

  // Active subscription — re-send manage-preferences link.
  if (existing?.status === "active") {
    const token = await createSubscriptionToken(
      existing.id,
      "manage_preferences",
    );
    await recordSubscriptionEvent("subscription.manage_link_issued", existing);
    return { subscription: existing, verificationToken: token, isNewSubscription: false };
  }

  // Pending subscription — re-send verification link and update categories.
  if (existing?.status === "pending") {
    await SubscriptionCategory.destroy({
      where: { subscriptionId: existing.id },
    });
    await SubscriptionCategory.bulkCreate(
      validCategoryIds.map((categoryId) => ({
        subscriptionId: existing.id,
        categoryId,
      })),
      { ignoreDuplicates: true },
    );

    const token = await createSubscriptionToken(existing.id, "verify_email");
    await recordSubscriptionEvent(
      "subscription.verification_resent",
      existing,
      { categoryIds: validCategoryIds },
    );
    return { subscription: existing, verificationToken: token, isNewSubscription: false };
  }

  // Create a brand-new subscription inside a transaction.
  const result = await EmailSubscription.sequelize!.transaction(async (tx) => {
    const subscription = await EmailSubscription.create(
      {
        email,
        status: "pending",
        consentAt: new Date(),
        verifiedAt: null,
        unsubscribedAt: null,
        source: "website",
      },
      { transaction: tx },
    );

    await SubscriptionCategory.bulkCreate(
      validCategoryIds.map((categoryId) => ({
        subscriptionId: subscription.id,
        categoryId,
      })),
      { transaction: tx },
    );

    return subscription;
  });

  const token = await createSubscriptionToken(result.id, "verify_email");
  await recordSubscriptionEvent("subscription.requested", result, {
    source: result.source,
    categoryIds: validCategoryIds,
  });
  return { subscription: result, verificationToken: token, isNewSubscription: true };
}

// ─── Verification ──────────────────────────────────────────────────────────────

export interface VerifyResult {
  subscription: EmailSubscription;
  categoryIds: string[];
  manageToken: string;
}

/**
 * Consumes a verify_email token and activates the subscription.
 */
export async function verifySubscription(rawToken: string): Promise<VerifyResult> {
  const { token, subscription } = await consumeToken(rawToken, "verify_email");

  if (subscription.status === "unsubscribed") {
    throw new ApiError(
      409,
      "SUBSCRIPTION_UNSUBSCRIBED",
      "This subscription has been cancelled. Subscribe again to receive updates.",
    );
  }

  await EmailSubscription.sequelize!.transaction(async (tx) => {
    await subscription.update(
      { status: "active", verifiedAt: new Date() },
      { transaction: tx },
    );
    await markTokenUsed(token);
  });

  const categoryRows = await SubscriptionCategory.findAll({
    where: { subscriptionId: subscription.id },
    attributes: ["categoryId"],
  });

  const categoryIds = categoryRows.map((r) => r.categoryId);
  const manageToken = await createSubscriptionToken(subscription.id, "manage_preferences");
  await recordSubscriptionEvent("subscription.verified", subscription, {
    categoryIds,
  });

  return { subscription, categoryIds, manageToken };
}

// ─── Manage preferences ───────────────────────────────────────────────────────

export interface ManagePreferencesResult {
  subscription: EmailSubscription;
  categoryIds: string[];
}

/**
 * Loads the current preferences for a manage-preferences token WITHOUT consuming it.
 */
export async function loadPreferences(
  rawToken: string,
): Promise<ManagePreferencesResult> {
  const tokenHash = hashToken(rawToken);

  const token = await SubscriptionToken.findOne({
    where: {
      tokenHash,
      purpose: "manage_preferences",
      usedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: EmailSubscription,
        as: "subscription",
        required: true,
      },
    ],
  });

  if (!token?.subscription) {
    throw tokenNotFound("manage_preferences");
  }

  if (token.subscription.status !== "active") {
    throw new ApiError(
      409,
      "SUBSCRIPTION_NOT_ACTIVE",
      "This subscription is not active. Please verify your email first.",
    );
  }

  const categoryRows = await SubscriptionCategory.findAll({
    where: { subscriptionId: token.subscription.id },
    attributes: ["categoryId"],
  });

  return {
    subscription: token.subscription,
    categoryIds: categoryRows.map((r) => r.categoryId),
  };
}

export interface UpdatePreferencesInput {
  rawToken: string;
  categoryIds: string[];
}

/**
 * Updates category preferences using a manage-preferences token. The token is
 * NOT consumed so the reader can make further changes within its TTL.
 */
export async function updatePreferences(
  input: UpdatePreferencesInput,
): Promise<ManagePreferencesResult> {
  const tokenHash = hashToken(input.rawToken);

  const token = await SubscriptionToken.findOne({
    where: {
      tokenHash,
      purpose: "manage_preferences",
      usedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: EmailSubscription,
        as: "subscription",
        required: true,
      },
    ],
  });

  if (!token?.subscription) {
    throw tokenNotFound("manage_preferences");
  }

  const subscription = token.subscription;

  if (subscription.status !== "active") {
    throw new ApiError(
      409,
      "SUBSCRIPTION_NOT_ACTIVE",
      "This subscription is not active.",
    );
  }

  const categories = await Category.findAll({
    where: { id: { [Op.in]: input.categoryIds }, isActive: true },
    attributes: ["id"],
  });
  const validCategoryIds = categories.map((c) => c.id);

  if (validCategoryIds.length === 0) {
    throw new ApiError(422, "INVALID_CATEGORIES", "No valid categories selected.");
  }

  await EmailSubscription.sequelize!.transaction(async (tx) => {
    await SubscriptionCategory.destroy({
      where: { subscriptionId: subscription.id },
      transaction: tx,
    });
    await SubscriptionCategory.bulkCreate(
      validCategoryIds.map((categoryId) => ({
        subscriptionId: subscription.id,
        categoryId,
      })),
      { transaction: tx },
    );
  });

  await recordSubscriptionEvent("subscription.preferences_updated", subscription, {
    categoryIds: validCategoryIds,
  });

  return { subscription, categoryIds: validCategoryIds };
}

// ─── Unsubscribe ──────────────────────────────────────────────────────────────

export interface UnsubscribeResult {
  email: string;
}

/**
 * Loads context for an unsubscribe token without consuming it.
 */
export async function loadUnsubscribeContext(rawToken: string): Promise<{ email: string }> {
  const tokenHash = hashToken(rawToken);

  const token = await SubscriptionToken.findOne({
    where: {
      tokenHash,
      purpose: "unsubscribe",
      usedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    include: [
      { model: EmailSubscription, as: "subscription", required: true },
    ],
  });

  if (!token?.subscription) {
    throw tokenNotFound("unsubscribe");
  }

  // Mask most of the email for display — avoids leaking the full address.
  const email = maskEmail(token.subscription.email);
  return { email };
}

/**
 * Confirms an unsubscription by consuming the token and marking the subscription
 * unsubscribed. Also adds a suppression record so future subscribes are silently
 * no-oped for this address.
 */
export async function confirmUnsubscribe(rawToken: string): Promise<UnsubscribeResult> {
  const { token, subscription } = await consumeToken(rawToken, "unsubscribe");

  if (subscription.status === "unsubscribed") {
    // Already unsubscribed — idempotent, still consume the token.
    await markTokenUsed(token);
    return { email: maskEmail(subscription.email) };
  }

  await EmailSubscription.sequelize!.transaction(async (tx) => {
    await subscription.update(
      { status: "unsubscribed", unsubscribedAt: new Date() },
      { transaction: tx },
    );
    await markTokenUsed(token);

    // Upsert into suppression table so future subscribes are silently ignored.
    await EmailSuppression.findOrCreate({
      where: { email: subscription.email },
      defaults: {
        email: subscription.email,
        reason: "unsubscribe",
        source: "subscription_flow",
      },
      transaction: tx,
    });
  });

  await recordSubscriptionEvent("subscription.unsubscribed", subscription);

  return { email: maskEmail(subscription.email) };
}

// ─── Cleanup helpers ───────────────────────────────────────────────────────────

/**
 * Deletes expired and used subscription tokens.
 * Returns the number of deleted rows.
 */
export async function cleanupExpiredSubscriptionTokens(
  now = new Date(),
): Promise<number> {
  const count = await SubscriptionToken.destroy({
    where: {
      [Op.or]: [
        { expiresAt: { [Op.lte]: now } },
        { usedAt: { [Op.ne]: null } },
      ],
    },
  });
  return count;
}

// ─── Private helpers ──────────────────────────────────────────────────────────

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");

  if (!local || !domain) {
    return "***@***";
  }

  const visible = local.length > 2 ? local.slice(0, 2) : local[0] ?? "*";
  return `${visible}***@${domain}`;
}
