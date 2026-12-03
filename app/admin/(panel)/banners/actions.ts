"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import {
  createBanner,
  deleteBanner,
  updateBanner,
  type BannerInput,
} from "@/lib/banners";

export type SimpleActionResult = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    throw new Error("Sesi admin tidak valid. Silakan login ulang.");
  }
}

function revalidateBanners() {
  revalidatePath("/");
  revalidatePath("/admin/banners");
}

function validateInput(input: BannerInput): string | null {
  if (!input.imageUrl.trim()) {
    return "Gambar banner wajib diunggah.";
  }
  if (!Number.isInteger(input.sortOrder)) {
    return "Urutan harus angka bulat.";
  }
  if (input.title && input.title.length > 120) {
    return "Judul maksimal 120 karakter.";
  }
  if (input.subtitle && input.subtitle.length > 200) {
    return "Sub-judul maksimal 200 karakter.";
  }

  return null;
}

export async function createBannerAction(input: BannerInput) {
  await requireAdmin();

  try {
    const error = validateInput(input);

    if (error) {
      return { ok: false, error } as SimpleActionResult;
    }

    await createBanner({
      ...input,
      imageUrl: input.imageUrl.trim(),
      title: input.title?.trim() || null,
      subtitle: input.subtitle?.trim() || null,
    });
    revalidateBanners();

    return { ok: true } as SimpleActionResult;
  } catch (error) {
    console.error("createBannerAction", error);
    return { ok: false, error: "Gagal menambah banner." } as SimpleActionResult;
  }
}

export async function updateBannerAction(id: string, input: BannerInput) {
  await requireAdmin();

  try {
    const error = validateInput(input);

    if (error) {
      return { ok: false, error } as SimpleActionResult;
    }

    await updateBanner(id, {
      ...input,
      imageUrl: input.imageUrl.trim(),
      title: input.title?.trim() || null,
      subtitle: input.subtitle?.trim() || null,
    });
    revalidateBanners();

    return { ok: true } as SimpleActionResult;
  } catch (error) {
    console.error("updateBannerAction", error);
    return { ok: false, error: "Gagal mengubah banner." } as SimpleActionResult;
  }
}

export async function deleteBannerAction(id: string) {
  await requireAdmin();

  try {
    await deleteBanner(id);
    revalidateBanners();

    return { ok: true } as SimpleActionResult;
  } catch (error) {
    console.error("deleteBannerAction", error);
    return { ok: false, error: "Gagal menghapus banner." } as SimpleActionResult;
  }
}
