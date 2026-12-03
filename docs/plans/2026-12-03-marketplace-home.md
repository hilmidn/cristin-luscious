# Plan: Marketplace Home (2026-12-03)

## Keputusan (dikonfirmasi ke Hilmi, 3 Des 2026)

- Home baru = `Navbar → BannerSlider → kategori chips + grid card produk → Footer`.
- `About` dan `FeaturedCheesecake` DIHAPUS TOTAL dari home (TIDAK dipindah ke halaman lain — Hilmi: "footer aja cukup"). JSON-LD Organization/WebSite di `page.tsx` TETAP (invisible, SEO).
- Banner = **admin-managed**: tabel `Banner`, jumlah slide bebas, tiap slide punya gambar (UploadThing) + `title`/`subtitle` OPSIONAL (boleh kosong), `sortOrder`, `isActive`.
- Card produk = marketplace style: foto besar, nama, harga, badge fulfillment, **tombol keranjang langsung di card** → membuka `AddProductSheet` yang SUDAH ADA (jangan bikin picker baru; aturan cap stok + "Pre-order only" tetap jalan).
- Kategori chips (Semua | Cookies | Donut | Cheesecake | Custom Cake | Brownies) — client-side filter di atas grid.
- STRICT atelier theme: NO rounded, hanya token `brand-*`, sharp box, `font-playfair` untuk heading, angka `font-mono`.
- Home tetap `revalidate = 60` — TIDAK ada angka stok live di card (aturan cache lama tetap berlaku); badge fulfillment boleh.

## Tasks

### 1. Schema `Banner` + migration
- `prisma/schema.prisma`: model `Banner { id, imageUrl, title?, subtitle?, sortOrder Int @default(0), isActive Boolean @default(true), createdAt }`.
- Migration via `npx prisma migrate diff --from-schema <old> --to-schema <new> --script` → `prisma/migrations/<ts>_add_banner/migration.sql` (JANGAN migrate dev ke DB produksi).
- `npx prisma format && npx prisma generate` sebelum tsc.

### 2. Admin CRUD banner — `/admin/banners`
- Server actions `app/admin/(panel)/banners/actions.ts` (`requireAdmin()` dulu, return union `{ok}|{ok:false,error}`, `revalidatePath("/")` setelah write).
- Page + `BannersClient.tsx`: TABLE atelier + per-row vertical-dots popover portal (pola ingredients). Form: upload gambar (`ImageUploader`), title/subtitle kosongbolehkan, sortOrder, toggle isActive.
- Tambah item nav di `components/admin/admin-nav.ts` — RE-READ file current sebelum patch (aturan skill).
- Sort = edit field sortOrder manual (keep simple; drag-drop ditolak untuk scope ini).

### 3. `BannerSlider` (client component)
- `components/BannerSlider.tsx`: scroll-snap horizontal + dots + panah di desktop; autoplay 5 detik, pause saat hover/interaksi; slide tanpa title = gambar polos.
- Gambar via `next/image`, fallback "NO IMAGE" placeholder kalau imageUrl kosong/rusak (pola yang sama dengan product detail).
- Kalau tidak ada banner aktif → section banner di-skip (bukan kotak kosong).

### 4. Rewrite `app/(site)/page.tsx`
- Buang import `About` + `FeaturedCheesecake`; sisip `BannerSlider` (fetch banner aktif, sortOrder asc) di atas grid.
- Data produk: tetap `getPublishedProducts()` + `getPublishedVariantStockMap()` (badges).
- Hati-hati: `Hero.tsx` masih dipakai? Hapus pemakaiannya dari home; file komponen lama (Hero/About/FeaturedCheesecake) dihapus kalau tak ada pemakai lain (grep dulu).

### 5. Card marketplace + kategori chips
- `components/ProductGrid.tsx` (client): grid responsif, foto besar, nama, harga ("Mulai Rp X" kalau multi-variant, `formatRupiah`), badge fulfillment (logika sama dengan ProductList sekarang), tombol keranjang → `AddProductSheet`.
- Chips kategori = state client-side, tanpa URL param (home ringan).
- Navbar: buang anchor `#about`; `#products` tetap resolve ke home (sudah ada guard `usePathname`).

### 6. Verifikasi
- `npx tsc --noEmit` + `npx eslint` file tersentuh. (`npm install` dulu di VPS — cek `df -h`, node_modules dihapus 20 Nov; swap 512M sudah ada.)
- Build compile+typecheck = sinyal verifikasi (page-data fail karena tanpa DATABASE_URL itu expected).
- Deploy: merge ke master → push → Vercel deploy → baru `migrate deploy` dari Mac (migration ADDITIVE, aman jalan sebelum/sesudah, tapi ikut urutan skill).

## Out of scope
- Stok live di card home, drag-drop sorting banner, halaman /about, video tutorial.
