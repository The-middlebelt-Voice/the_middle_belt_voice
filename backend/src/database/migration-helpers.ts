import { DataTypes, Sequelize, type QueryInterface } from "sequelize";

export const currentTimestamp = Sequelize.literal("CURRENT_TIMESTAMP");
export const emptyJsonObject = Sequelize.literal("'{}'::jsonb");
export const emptyJsonArray = Sequelize.literal("'[]'::jsonb");

export const idPrimaryKey = {
  type: DataTypes.UUID,
  allowNull: false,
  primaryKey: true,
  defaultValue: Sequelize.literal("gen_random_uuid()"),
} as const;

export const timestampColumns = {
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: currentTimestamp,
  },
  updated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: currentTimestamp,
  },
} as const;

export const createdAtColumn = {
  type: DataTypes.DATE,
  allowNull: false,
  defaultValue: currentTimestamp,
} as const;

export const softDeleteColumn = {
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
} as const;

export async function addCheckConstraint(
  queryInterface: QueryInterface,
  tableName: string,
  constraintName: string,
  expression: string,
): Promise<void> {
  await queryInterface.sequelize.query(
    `ALTER TABLE "${tableName}" ADD CONSTRAINT "${constraintName}" CHECK (${expression})`,
  );
}

export async function addIndex(
  queryInterface: QueryInterface,
  tableName: string,
  fields: string[],
  options: { name: string; unique?: boolean } = { name: "" },
): Promise<void> {
  await queryInterface.addIndex(tableName, fields, options);
}
