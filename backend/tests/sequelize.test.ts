import { describe, expect, it } from "vitest";
import { createSequelize } from "../src/database/sequelize.js";

describe("Sequelize connection options", () => {
  it("passes the configured CA certificate to SSL", async () => {
    const sequelize = createSequelize(
      "postgresql://user:password@localhost:5432/test",
      {
        ssl: true,
        sslCa: "test-certificate",
      },
    );

    expect(
      (sequelize.config.dialectOptions as { ssl?: unknown }).ssl,
    ).toEqual({
      require: true,
      rejectUnauthorized: true,
      ca: "test-certificate",
    });

    await sequelize.close();
  });

  it("does not configure SSL when disabled", async () => {
    const sequelize = createSequelize(
      "postgresql://user:password@localhost:5432/test",
    );

    expect(
      (sequelize.config.dialectOptions as { ssl?: unknown }).ssl,
    ).toBeUndefined();

    await sequelize.close();
  });
});
