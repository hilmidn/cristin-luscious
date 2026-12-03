import "server-only";

import { getPrisma } from "./prisma";

export type BannerInput = {
  imageUrl: string;
  title: string | null;
  subtitle: string | null;
  sortOrder: number;
  isActive: boolean;
};

/**
 * Banner aktif untuk beranda, urut sesuai sortOrder (kecil dulu).
 */
export async function getActiveBanners() {
  const prisma = getPrisma();

  return prisma.banner.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

/**
 * Semua banner untuk admin (termasuk non-aktif).
 */
export async function getAllBanners() {
  const prisma = getPrisma();

  return prisma.banner.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function createBanner(input: BannerInput) {
  const prisma = getPrisma();

  return prisma.banner.create({ data: input });
}

export async function updateBanner(id: string, input: BannerInput) {
  const prisma = getPrisma();

  await prisma.banner.update({ where: { id }, data: input });
}

export async function deleteBanner(id: string) {
  const prisma = getPrisma();

  await prisma.banner.delete({ where: { id } });
}
