import PageHeading from "@/components/admin/PageHeading";
import { ClosuresClient } from "@/components/admin/closures/ClosuresClient";
import { getAllClosuresForAdmin } from "@/lib/closures";

export const dynamic = "force-dynamic";

export default async function AdminClosuresPage() {
  const closures = await getAllClosuresForAdmin();

  return (
    <>
      <PageHeading
        eyebrow="Pesanan"
        title="Tanggal Tutup"
        accent="Libur"
        description="Rentang hari libur toko. Pre-order web untuk tanggal tersebut ditolak; ambil hari ini tetap bisa selama stok cukup."
      />

      <div className="mt-8">
        <ClosuresClient closures={closures} />
      </div>
    </>
  );
}
