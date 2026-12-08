import "server-only";

import { getPrisma } from "@/lib/prisma";
import {
  dateKeyLabel,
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

function dateKeyToDate(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day));
}

/** Semua rentang tutup untuk tabel admin: yang akan datang dulu, lalu riwayat terbaru. */
export async function getAllClosuresForAdmin() {
  const rows = await getPrisma().orderClosure.findMany({
    orderBy: [{ startDate: "desc" }],
    take: 50,
  });

  return rows.map((row) => ({
    id: row.id,
    startDate: jakartaDateKey(row.startDate),
    endDate: jakartaDateKey(row.endDate),
    reason: row.reason,
  }));
}

export type ClosureInput = {
  from: string;
  to: string;
  reason: string | null;
};

export async function createOrderClosure(input: ClosureInput) {
  const prisma = getPrisma();

  const existing = await prisma.orderClosure.findMany({
    where: {
      startDate: { lte: dateKeyToDate(input.to) },
      endDate: { gte: dateKeyToDate(input.from) },
    },
  });

  if (existing.length > 0) {
    const clash = existing[0];

    return {
      ok: false as const,
      error: `Rentang bertabrakan dengan tanggal tutup ${dateKeyLabel(jakartaDateKey(clash.startDate))} – ${dateKeyLabel(jakartaDateKey(clash.endDate))}.`,
    };
  }

  await prisma.orderClosure.create({
    data: {
      startDate: dateKeyToDate(input.from),
      endDate: dateKeyToDate(input.to),
      reason: input.reason,
    },
  });

  return { ok: true as const };
}

export async function deleteOrderClosure(id: string) {
  await getPrisma().orderClosure.delete({
    where: { id },
  });

  return { ok: true as const };
}
