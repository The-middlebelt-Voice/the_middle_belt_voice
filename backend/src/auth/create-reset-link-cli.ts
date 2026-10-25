import { env, resolveCorsOrigins } from "../config/env.js";
import { closeDatabase } from "../database/sequelize.js";
import { requestPasswordReset } from "./admin-auth-service.js";
import { emailSchema } from "./validation.js";

async function main(): Promise<void> {
  const emailInput = process.argv[2];

  if (!emailInput) {
    throw new Error(
      "Usage: pnpm admin:reset-link <administrator-email>",
    );
  }

  const email = emailSchema.parse(emailInput);
  const reset = await requestPasswordReset(email, "admin-cli");

  if (!reset) {
    throw new Error("No active administrator account was found.");
  }

  const frontendOrigin = resolveCorsOrigins(env)[0];

  if (!frontendOrigin) {
    throw new Error("No frontend origin is configured.");
  }

  const resetUrl = new URL("/admin/reset-password", frontendOrigin);
  resetUrl.hash = new URLSearchParams({ token: reset.rawToken }).toString();

  console.info("Password reset link generated.");
  console.info(`Expires: ${reset.expiresAt.toISOString()}`);
  console.info(resetUrl.toString());
  console.info("The link can be used once. Do not save or share it.");
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`Password reset link generation failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
