import { Sequelize } from "sequelize";
import { env } from "../config/env.js";

export interface DatabaseOptions {
  ssl?: boolean;
  poolMax?: number;
  logging?: boolean;
}

let sequelizeInstance: Sequelize | undefined;

export function createSequelize(
  databaseUrl: string,
  options: DatabaseOptions = {},
): Sequelize {
  return new Sequelize(databaseUrl, {
    dialect: "postgres",
    protocol: "postgres",
    logging: options.logging ?? false,
    timezone: "+00:00",
    define: {
      underscored: true,
      timestamps: true,
    },
    dialectOptions: options.ssl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        }
      : undefined,
    pool: {
      max: options.poolMax ?? 10,
      min: 0,
      acquire: 30_000,
      idle: 10_000,
    },
  });
}

export function isDatabaseConfigured(): boolean {
  return Boolean(env.DATABASE_URL);
}

export function getSequelize(): Sequelize {
  if (!sequelizeInstance) {
    if (!env.DATABASE_URL) {
      throw new Error(
        "Database connection is not configured - DATABASE_URL is required",
      );
    }

    sequelizeInstance = createSequelize(env.DATABASE_URL, {
      ssl: env.DATABASE_SSL,
    });
  }

  return sequelizeInstance;
}

export async function closeDatabase(): Promise<void> {
  if (!sequelizeInstance) {
    return;
  }

  const connection = sequelizeInstance;
  sequelizeInstance = undefined;
  await connection.close();
}
