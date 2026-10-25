import { createMigrator } from "./migrator.js";
import { getSequelize } from "./sequelize.js";

type Command = "up" | "down" | "status";

const commands: Command[] = ["up", "down", "status"];

function parseCommand(value: string | undefined): Command {
  const command = value ?? "status";

  if (!commands.includes(command as Command)) {
    throw new Error(
      `Unknown database command "${command}". Use one of: ${commands.join(", ")}`,
    );
  }

  return command as Command;
}

async function main(): Promise<void> {
  const command = parseCommand(process.argv[2]);
  const sequelize = getSequelize();
  const migrator = createMigrator(sequelize);

  try {
    if (command === "up") {
      const applied = await migrator.up();
      const names = applied.map((migration) => migration.name);

      console.info(
        names.length > 0
          ? `Applied migrations:\n${names.join("\n")}`
          : "No pending migrations.",
      );
      return;
    }

    if (command === "down") {
      const reverted = await migrator.down();
      const names = reverted.map((migration) => migration.name);

      console.info(
        names.length > 0
          ? `Reverted migrations:\n${names.join("\n")}`
          : "No migrations to revert.",
      );
      return;
    }

    const executed = await migrator.executed();
    const pending = await migrator.pending();

    console.info(
      [
        `Applied (${executed.length}):`,
        ...executed.map((migration) => `  ${migration.name}`),
        `Pending (${pending.length}):`,
        ...pending.map((migration) => `  ${migration.name}`),
      ].join("\n"),
    );
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`Database command failed: ${message}`);
  process.exitCode = 1;
});
