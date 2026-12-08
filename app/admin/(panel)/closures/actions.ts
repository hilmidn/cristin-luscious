"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import {
  isDateKeyValue,
  jakartaStartOfDay,
  toDateInputValue,
} from "@/lib/order-types";
import {
  createOrderClosure,
  deleteOrderClosure,
} from "@/lib/closures";

export type SimpleActionResult = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    throw new Error("Sesi admin tidak valid. Silakan login ulang.");
  }
}

function revalidateClosures() {
  revalidatePath("/order");
  revalidatePath("/admin/closures");
}

function validateInput(from: string, to: string, reason: string | null): string | null {
  if (!isDateKeyValue(from) || !isDateKeyValue(to)) {
    return "Tanggal mulai dan tanggal selesai wajib diisi.";
  }
  if (reason && reason.length > 120) {
    return "Alasan maksimal 120 karakter.";
  }

  return null;
}

export async function createOrderClosureAction(
  from: string,
  to: string,
  reason: string | null,
) {
  await requireAdmin();

  try {
    const error = validateInput(from, to, reason);

    if (error) {
      return { ok: false, error } as SimpleActionResult;
    }

    // Satu hari = rentang sama dengan dirinya; urutan terbalik diperbaiki.
    const [start, end] = from <= to ? [from, to] : [to, from];

    const todayKey = toDateInputValue(jakartaStartOfDay(new Date()));

    if (end < todayKey) {
      return {
        ok: false,
        error: "Tanggal tutup sudah lewat — tidak ada gunanya dicatat.",
      } as SimpleActionResult;
    }

    const result = await createOrderClosure({
      from: start,
      to: end,
      reason: reason?.trim() || null,
    });

    if (!result.ok) {
      return result as SimpleActionResult;
    }

    revalidateClosures();

    return { ok: true } as SimpleActionResult;
  } catch (error) {
    console.error("createOrderClosureAction", error);
    return {
      ok: false,
      error: "Gagal menambah tanggal tutup.",
    } as SimpleActionResult;
  }
}

export async function deleteOrderClosureAction(id: string) {
  await requireAdmin();

  try {
    await deleteOrderClosure(id);
    revalidateClosures();

    return { ok: true } as SimpleActionResult;
  } catch (error) {
    console.error("deleteOrderClosureAction", error);
    return {
      ok: false,
      error: "Gagal menghapus tanggal tutup.",
    } as SimpleActionResult;
  }
}
