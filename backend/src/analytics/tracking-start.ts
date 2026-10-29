import { Op } from "sequelize";
import { ContentView } from "../models/index.js";

/**
 * Returns the earliest `viewed_at` timestamp in the `content_views` table,
 * or `null` when no view records exist. This establishes when reliable view
 * tracking began and lets the frontend distinguish "no historical traffic yet"
 * from "tracking exists but this period had zero views".
 *
 * The value is the earliest recorded event, not the migration creation date.
 * If the table was created but no views have been recorded, this returns null.
 */
export async function getTrackingStartDate(): Promise<Date | null> {
  const earliest = await ContentView.findOne({
    attributes: ["viewedAt"],
    order: [["viewedAt", "ASC"]],
    limit: 1,
    where: { viewedAt: { [Op.ne]: null } },
  });

  return earliest?.viewedAt ?? null;
}
