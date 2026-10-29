import { DataTypes } from "sequelize";
import type { MigrationFunction } from "../migrator.js";
import { addIndex } from "../migration-helpers.js";

export const up: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.sequelize.query(`
    INSERT INTO categories (id, name, slug, description, is_active, sort_order, created_at, updated_at)
    VALUES (
      gen_random_uuid(),
      'Magazines',
      'magazines',
      'Editorial category for digital magazine editions.',
      true,
      100,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT (slug) DO NOTHING
  `);

  await queryInterface.addColumn("magazine_editions", "category_id", {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: "categories", key: "id" },
    onUpdate: "CASCADE",
    onDelete: "RESTRICT",
  });

  await queryInterface.sequelize.query(`
    UPDATE magazine_editions
    SET category_id = (SELECT id FROM categories WHERE slug = 'magazines')
    WHERE category_id IS NULL
  `);

  await addIndex(queryInterface, "magazine_editions", ["category_id"], {
    name: "idx_magazine_editions_category_id",
  });
};

export const down: MigrationFunction = async ({ context }) => {
  const queryInterface = context.sequelize.getQueryInterface();

  await queryInterface.removeIndex(
    "magazine_editions",
    "idx_magazine_editions_category_id",
  );
  await queryInterface.removeColumn("magazine_editions", "category_id");
};
