// keep the same imports/signature as the other migrations
export const up = async ({ context: queryInterface }: any) => {
  const table = await queryInterface.describeTable("admin_users");
  if (!table.profile_image_url) {
    await queryInterface.addColumn("admin_users", "profile_image_url", {
      type: "TEXT", // match the model in src/models/admin-user.ts
      allowNull: true,
    });
  }
};

export const down = async ({ context: queryInterface }: any) => {
  await queryInterface.removeColumn("admin_users", "profile_image_url");
};