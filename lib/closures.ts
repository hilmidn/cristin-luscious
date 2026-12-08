import "server-only";

import { getPrisma } from "@/lib/prisma";
import {
  jakartaDateKey,
  jakartaStartOfDay,
  type ClosureRange,
} from "@/lib/order-types";

/** Rentang tutup yang masih relevan (endDate >= hari ini WIB), urut dari yang paling awal. */
export async function getUpcomingClosures(): Promise<ClosureRange[]> {
  const rows = await getPrisma().orderClosure.findMany({
    where: { endDate: { gte: jakartaStartOfDay(new Date()) } },
    orderBy: { startDate: "asc" },
  });

  return rows.map((row) => ({
    startDate: jakartaDateKey(row.startDate),
    endDate: jakartaDateKey(row.endDate),
    reason: row.reason,
  }));
}
