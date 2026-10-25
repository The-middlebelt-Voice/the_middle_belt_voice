import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Sequelize } from "sequelize";
import { SequelizeStorage, Umzug } from "umzug";

export interface MigrationContext {
  sequelize: Sequelize;
}

export interface MigrationParams {
  name: string;
  path?: string;
  context: MigrationContext;
}

export type MigrationFunction = (
  params: MigrationParams,
) => Promise<unknown>;

const migrationsDirectory = fileURLToPath(
  new URL("./migrations", import.meta.url),
);

interface MigrationModule {
  up?: MigrationFunction;
  down?: MigrationFunction;
}

async function loadMigration(
  migrationPath: string | undefined,
): Promise<MigrationModule> {
  if (!migrationPath) {
    throw new Error("Database migrations must resolve to a file on disk");
  }

  const extension = path.extname(migrationPath).toLowerCase();
  const fileUrl = pathToFileURL(migrationPath).href;

  if (extension === ".ts" || extension === ".mts" || extension === ".cts") {
    const { tsImport } = await import("tsx/esm/api");
    return (await tsImport(fileUrl, import.meta.url)) as MigrationModule;
  }

  return (await import(fileUrl)) as MigrationModule;
}

async function discoverMigrations() {
  const entries = await readdir(migrationsDirectory, { withFileTypes: true });
  const migrationPaths = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(?:ts|js)$/.test(entry.name) &&
        !entry.name.endsWith(".d.ts"),
    )
    .map((entry) => path.join(migrationsDirectory, entry.name))
    .sort();

  return Promise.all(
    migrationPaths.map(async (migrationPath) => {
      const name = path.basename(
        migrationPath,
        path.extname(migrationPath),
      );
      const migration = await loadMigration(migrationPath);

      if (typeof migration.up !== "function") {
        throw new Error(`Migration ${name} does not export an up function`);
      }

      return {
        name,
        path: migrationPath,
        up: migration.up,
        down: migration.down,
      };
    }),
  );
}

export function createMigrator(sequelize: Sequelize): Umzug<MigrationContext> {
  return new Umzug<MigrationContext>({
    migrations: discoverMigrations,
    context: { sequelize },
    storage: new SequelizeStorage({
      sequelize,
      tableName: "sequelize_meta",
    }),
    logger: undefined,
  });
}

export { migrationsDirectory };
