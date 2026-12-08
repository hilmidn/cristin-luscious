# Order Closures — Tanggal Tutup Pre-order

> **For Hermes:** gunakan alur implementasi task-by-task (satu commit per task, verifikasi `npx tsc --noEmit` + eslint file yang disentuh).

**Goal:** Hilmi bisa menutup rentang tanggal (libur) sehingga web /order menolak pre-order untuk tanggal tersebut, lengkap dengan banner alasan.

**Architecture:** tabel baru `OrderClosure` (range startDate–endDate, WIB, non-overlap) + helper murni di `lib/order-types.ts` (`isClosedDate`, `nextOpenPreOrderDate`) + enforcement di `saveOrderCore` (origin WEB saja) + banner/state di `OrderFlow` + halaman admin `/admin/closures` + endpoint `GET /api/v1/closures` untuk Flutter.

**Keputusan desain (dikonfirmasi Hilmi, 8 Des 2026):**
1. Scope = **pre-order saja**. "Ambil hari ini" (STOCK, `isTodayWib`) tetap bisa walau hari ini tutup.
2. Input admin = **range dari–sampai** (1 hari = range sama dengan dirinya).
3. **Reason tampil sebagai banner** di /order.
4. Origin `ADMIN` (form admin + API mobile `POST /api/v1/orders`) **bypass** closure — admin boleh buat order di tanggal tutup. Basis: `app/api/v1/orders/route.ts:42` memanggil `saveOrderCore(..., "ADMIN")`, jadi cukup gate di origin WEB dan mobile tidak terganggu.
5. Tanggal tutup = **tutup pre-order saja**, tidak mengubah stok/fulfillment logic lain.

**Rolloout order (WAJIB):** tabel baru ADDITIVE → `npx prisma migrate deploy` di Mac SEBELUM merge/deploy kode (kode baru SELECT tabel ini di /order — deploy dulu tanpa tabel = /order 500).

---

## Task 1: Setup branch + install deps

**Objective:** branch siap, node_modules terpasang.

1. `df -h /` dulu (disk >85% → `npm cache clean --force` dulu).
2. `npm install` di `~/projects/cristin-luscious` (clone baru, node_modules belum ada).
3. `git config --local user.name "Zulhilmi Dharma" && git config --local user.email zulhilmidharma@gmail.com`.

## Task 2: Schema + migration SQL

**Objective:** model `OrderClosure` + migration file.

1. `prisma/schema.prisma` — ikuti konvensi repo (`@@map` snake_case, id cuid):
   ```prisma
   model OrderClosure {
     id        String   @id @default(cuid())
     startDate DateTime @db.Date
     endDate   DateTime @db.Date
     reason    String?
     createdAt DateTime @default(now())
     updatedAt @updatedAt

     @@index([startDate])
     @@map("order_closures")
   }
   ```
2. Generate migration tanpa DB (Prisma 7: `--from-schema`, BUKAN `--from-schema-datamodel`):
   ```bash
   npx prisma format
   cp prisma/schema.prisma /tmp/schema-new.prisma
   git show HEAD:prisma/schema.prisma > /tmp/schema-old.prisma
   npx prisma generate
   npx prisma migrate diff --from-schema /tmp/schema-old.prisma --to-schema /tmp/schema-new.prisma --script \
     > prisma/migrations/<YYYYMMDDHHMMSS>_add_order_closures/migration.sql
   ```
3. Verifikasi isi migration.sql (harus CREATE TABLE `order_closures` + index). Commit: `feat: add OrderClosure model + migration`.

## Task 3: Helper murni + unit test (TDD)

**Objective:** logika tanggal teruji di `lib/order-types.ts` (client-safe, tanpa import prisma).

1. **Tulis test dulu** di `tests/order-types.test.ts` (extend file yang ada, node:test + assert):
   ```ts
   // closure range 2026-12-24..2026-12-26
   assert.equal(isClosedDate("2026-12-25", [{ startDate: "2026-12-24", endDate: "2026-12-26", reason: null }]), true);
   assert.equal(isClosedDate("2026-12-23", [ ... ]), false);
   assert.equal(isClosedDate("2026-12-27", [ ... ]), false);
   assert.equal(isClosedDate("2026-12-24", []), false);
   // nextOpenPreOrderDate: H+3 jatuh di dalam closure → geser ke tanggal buka pertama
   //  (now = 2026-12-21, closure 24–26 → H+3 = 24, expected "2026-12-27")
   assert.equal(nextOpenPreOrderDate(closures, new Date("2026-12-21T12:00:00.000Z")), "2026-12-27");
   // tanpa closure → persis H+3
   assert.equal(nextOpenPreOrderDate([], new Date("2026-12-21T12:00:00.000Z")), "2026-12-24");
   ```
2. Run (harus FAIL — fungsi belum ada): `npx tsx --test tests/order-types.test.ts`
3. Implement di `lib/order-types.ts`:
   ```ts
   export type ClosureRange = { startDate: string; endDate: string; reason: string | null };

   function shiftDateKey(dateKey: string, days: number): string {
     const [y, m, d] = dateKey.split("-").map(Number);
     return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
   }

   /** True bila dateKey (WIB) jatuh di salah satu range tutup. String compare aman: format YYYY-MM-DD. */
   export function isClosedDate(dateKey: string, closures: readonly ClosureRange[]): boolean {
     return closures.some((c) => dateKey >= c.startDate && dateKey <= c.endDate);
   }

   /** Tanggal buka pertama >= H+3 WIB — melewati tanggal tutup (guard 60 hari). */
   export function nextOpenPreOrderDate(closures: readonly ClosureRange[], now = new Date()): string {
     let candidate = minimumPreOrderDate(now);
     for (let i = 0; i < 60; i += 1) {
       if (!isClosedDate(candidate, closures)) return candidate;
       candidate = shiftDateKey(candidate, 1);
     }
     return candidate;
   }
   ```
4. Run test → PASS. Commit: `feat: closure date helpers + tests`.

## Task 4: Enforcement di saveOrderCore

**Objective:** WEB origin ditolak untuk pre-order di tanggal tutup; ambil hari ini & ADMIN lolos.

1. `lib/order-save.ts` — tambahkan import `isClosedDate` + `ClosureRange` dari `@/lib/order-types`.
2. Samping blok `origin === "WEB" && !isAllowedWebOrderDate(...)` (±line 424), tambahkan cek closure. Range di-query SEKALI di luar tx (read-only, tidak butuh konsistensi tx): hanya `endDate >= hariIni` yang relevan:
   ```ts
   if (origin === "WEB") {
     const dateKey = jakartaDateKey(scheduledAt);
     const closures = await prisma.orderClosure.findMany({
       where: { endDate: { gte: jakartaStartOfDay(new Date()) } },
       select: { startDate: true, endDate: true, reason: true },
     });
     const ranges = closures.map((c) => ({
       startDate: jakartaDateKey(c.startDate),
       endDate: jakartaDateKey(c.endDate),
       reason: c.reason,
     }));
     if (!isTodayWib(scheduledAt) && isClosedDate(dateKey, ranges)) {
       throw new Error("Toko tutup pada tanggal tersebut (libur). Silakan pilih tanggal lain.");
     }
   }
   ```
   Catatan: `submitWebOrder` menangkap error ini jadi `{ok:false,error}` (union) — pesan Indonesian, aman sampai browser. JANGAN ubah ke throw di action publik.
3. Verifikasi: `npx tsc --noEmit` + `npx eslint lib/order-save.ts`. Commit: `feat: block web pre-order on closed dates`.

## Task 5: Banner + guard di /order (OrderFlow)

**Objective:** customer lihat banner tutup + tidak bisa submit tanggal tutup.

1. `lib/closures.ts` (server-only, kecil):
   ```ts
   import { getPrisma } from "@/lib/prisma";
   import { jakartaDateKey } from "@/lib/order-types";
   import type { ClosureRange } from "@/lib/order-types";

   /** Range tutup yang masih relevan (endDate >= hari ini WIB), urut mulai. */
   export async function getUpcomingClosures(): Promise<ClosureRange[]> {
     const rows = await getPrisma().orderClosure.findMany({
       where: { endDate: { gte: jakartaStartOfDay(new Date()) } },
       orderBy: { startDate: "asc" },
     });
     return rows.map((c) => ({
       startDate: jakartaDateKey(c.startDate),
       endDate: jakartaDateKey(c.endDate),
       reason: c.reason,
     }));
   }
   ```
2. `app/(site)/order/page.tsx`: ambil `closures` (Promise.all bareng yang ada), pass ke `PageFlow` sebagai prop `closures`.
3. `components/OrderFlow.tsx`:
   - Props: tambah `closures: ClosureRange[]`.
   - Label range untuk banner: `"24–26 Des 2026"` (satu hari = label tunggal); gabungkan dengan `dateKeyLabel`/custom format + reason.
   - `minimumPreorderDate` dihitung ulang: `const minimumPreorderDate = useMemo(() => nextOpenPreOrderDate(closures), [closures])` — default & min date-picker otomatis lewat tanggal tutup (H+3 ditunda).
   - Init `preorderDate` = `nextOpenPreOrderDate(closures)` (bukan H+3 mentah).
   - Banner di atas section fulfillment, hanya bila ada closure: style atelier — border `brand-border`/`brand-dark`, teks `Toko tutup: 24–26 Des 2026 — Libur Idulfitri. Pre-order untuk tanggal tersebut tidak tersedia.` Tanpa rounded.
   - `<input type="date">` tidak bisa disable per hari → onChange: bila `isClosedDate(value, closures)` → JANGAN set; tampilkan inline error di bawah input (`Tanggal <X> toko tutup. Pilih tanggal lain.`), nilai lama dipertahankan.
   - Submit PRE_ORDER disabled + pesan merah bila `isClosedDate(preorderDate, closures)` (pola sama dengan lock stok yang sudah ada — defense in depth, server tetap hard-fail).
4. Verifikasi: `npx tsc --noEmit` + `npx eslint components/OrderFlow.tsx app/\(site\)/order/page.tsx lib/closures.ts`. Commit: `feat: closure banner + date guard on /order`.

## Task 6: Admin page /admin/closures

**Objective:** Hilmi kelola range tutup dari admin, mobile-first.

1. `app/admin/(panel)/closures/actions.ts` (`"use server"`, guard `requireAdmin()` dulu):
   - `createOrderClosure(input: { from: string; to: string; reason: string | null })`:
     - Validasi `isDateKeyValue` keduanya; swap bila `from > to`; tolak overlap dengan range existing (`!(to < existing.start || from > existing.end)`) → error Indonesian: "Rentang bertabrakan dengan tanggal tutup 24–26 Des 2026."
     - Return `{ok:true} | {ok:false,error}` (union, bukan throw).
     - `revalidatePath("/order")` + `revalidatePath("/admin/closures")`.
   - `deleteOrderClosure(id: string)`: hapus + revalidate sama.
2. `app/admin/(panel)/closures/page.tsx`: `export const dynamic = "force-dynamic"`, query semua range `endDate >= today` + riwayat terbaru (limit ~20), render client.
3. `components/admin/closures/ClosuresClient.tsx`: atelier theme ketat — tabel (Rentang | Reason | Aksi), form: 2× `<input type="date">` + reason (nullable) + tombol Simpan. Aksi per baris = ikon `MoreVertical` + portal popover ke `document.body` (pola yang sudah mapan — salin dari halaman ingredients/banners, JANGAN inline dropdown). Modals mobile = full-width bottom sheet (`items-end sm:items-center`). ZERO rounded.
4. `components/admin/admin-nav.ts`: tambah item "Tanggal Tutup" → `/admin/closures` — **re-read file dulu sebelum patch** (nav diverge antar branch; patch dari state branch lain = phantom import).
5. Verifikasi: `npx tsc --noEmit` + `npx eslint` file sentuh. Commit: `feat: admin closures page`.

## Task 7: API mobile GET /api/v1/closures

**Objective:** Flutter bisa nolak tanggal tutup di date-picker-nya nanti.

1. `app/api/v1/closures/route.ts`: `export const dynamic = "force-dynamic"`, guard `requireApiUser(request)`, return `{ok:true, closures: ClosureRange[]}` (endDate >= today WIB). Logic reuse `getUpcomingClosures()` dari Task 5 — DRY.
2. Verifikasi: `npx tsc --noEmit` + eslint. Commit: `feat: v1 closures endpoint`.

## Task 8: Verifikasi penuh + ringkasan

1. `npx tsx --test tests/order-types.test.ts` → semua PASS.
2. `npx tsc --noEmit` → clean.
3. `npx eslint` semua file yang disentuh → clean.
4. `npm run build` — diperbolehkan GAGAL di collect-page-data (tak ada DATABASE_URL di clone); compile+typecheck pass = sinyal sukses (konvensi repo).
5. Ringkas commit list, laporkan ke Hilmi. Push HANYA setelah izin eksplisit.

---

## Out of scope (YAGNI)

- recurring/annual closure (tiap tahun sama) — tambah nanti kalau terbukti sering.
- menandai tanggal tutup di kalendar custom (input date native) — tiadakan via min/state seperti di atas.
- notifikasi customer — tidak diminta.
