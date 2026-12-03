import PageHeading from "@/components/admin/PageHeading";
import { BannersClient } from "@/components/admin/banners/BannersClient";
import { getAllBanners } from "@/lib/banners";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  const banners = await getAllBanners();

  return (
    <>
      <PageHeading
        eyebrow="Beranda"
        title="Banner"
        accent="Promo"
        description="Kelola slide banner di beranda. Slide tanpa judul tampil sebagai gambar polos; banner non-aktif disembunyikan dari beranda."
      />

      <div className="mt-8">
        <BannersClient banners={banners} />
      </div>
    </>
  );
}
