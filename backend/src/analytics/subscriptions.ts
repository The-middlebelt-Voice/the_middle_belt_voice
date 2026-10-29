import { Op } from "sequelize";
import { EmailSubscription } from "../models/index.js";

export function countActiveSubscribersAt(date: Date): Promise<number> {
  return EmailSubscription.count({
    where: {
      verifiedAt: { [Op.lt]: date },
      [Op.or]: [
        { unsubscribedAt: null },
        { unsubscribedAt: { [Op.gte]: date } },
      ],
    },
  });
}
