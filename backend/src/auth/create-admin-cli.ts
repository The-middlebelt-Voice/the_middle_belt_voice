import { createInterface } from "node:readline/promises";
import { closeDatabase } from "../database/sequelize.js";
import { createInitialAdministrator } from "./admin-auth-service.js";
import { promptHidden } from "./cli-prompts.js";

interface AdministratorInput {
  email: string;
  displayName: string;
  password: string;
}

async function readNonInteractiveInput(): Promise<AdministratorInput> {
  let rawInput = "";

  for await (const chunk of process.stdin) {
    rawInput += chunk.toString();

    if (rawInput.length > 16_384) {
      throw new Error("Non-interactive input is too large.");
    }
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawInput);
  } catch {
    throw new Error("Non-interactive input must be valid JSON.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("email" in parsed) ||
    !("displayName" in parsed) ||
    !("password" in parsed) ||
    typeof parsed.email !== "string" ||
    typeof parsed.displayName !== "string" ||
    typeof parsed.password !== "string"
  ) {
    throw new Error(
      "Provide email, displayName, and password strings on stdin.",
    );
  }

  return {
    email: parsed.email,
    displayName: parsed.displayName,
    password: parsed.password,
  };
}

async function readInteractiveInput(): Promise<AdministratorInput> {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let email = "";
  let displayName = "";

  try {
    email = (await readline.question("Administrator email: ")).trim();
    displayName = (
      await readline.question("Display name: ")
    ).trim();
  } finally {
    readline.close();
  }

  const password = await promptHidden("Password (minimum 12 characters): ");
  const confirmation = await promptHidden("Confirm password: ");

  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  return { email, displayName, password };
}

async function main(): Promise<void> {
  const input =
    process.stdin.isTTY && process.stdout.isTTY
      ? await readInteractiveInput()
      : await readNonInteractiveInput();

  const administrator = await createInitialAdministrator(input);

  console.info(
    `Initial administrator created for ${administrator.email}.`,
  );
  console.info(
    "The password is stored as an Argon2id hash. Sign in at /admin/login.",
  );
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`Administrator creation failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
