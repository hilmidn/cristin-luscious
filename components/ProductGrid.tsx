"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import AddProductSheet from "@/components/AddProductSheet";
import { productImageSrc, type CatalogProduct } from "@/lib/catalog-types";
import { formatRupiah } from "@/lib/order-types";

type ProductGridProps = {
  products: CatalogProduct[];
  stock: Record<string, number>;
};

function priceLabel(product: CatalogProduct): string {
  const prices = product.variants
    .map((variant) => variant.priceAmount)
    .filter((price): price is number => typeof price === "number");

  if (prices.length === 0) return "Harga menyusul";

  const min = Math.min(...prices);

  return prices.length > 1 ? `Mulai ${formatRupiah(min)}` : formatRupiah(min);
}

/**
 * Grid kartu gaya marketplace untuk beranda: foto besar, nama, harga, badge
 * ketersediaan, tombol keranjang langsung di kartu (buka AddProductSheet).
 * Tanpa angka stok live — halaman ini ISR revalidate 60.
 */
export default function ProductGrid({ products, stock }: ProductGridProps) {
  const [sheetProductId, setSheetProductId] = useState<string | null>(null);

  return (
    <section
      id="products"
      className="bg-brand-bg py-10 text-brand-dark md:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 md:px-8 lg:px-12">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <span className="mb-2 block font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-brand-text">
              Katalog
            </span>
            <h2 className="font-playfair text-3xl font-bold uppercase tracking-tight text-brand-dark md:text-5xl">
              Menu Kami
            </h2>
          </div>
          <p className="hidden max-w-xs text-right font-sans text-xs font-light leading-relaxed text-brand-text md:block">
            Pesan langsung dari sini — ambil hari ini kalau stok cukup, atau
            pre-order untuk tanggal lain.
          </p>
        </div>

        {products.length === 0 ? (
          <div className="border border-dashed border-brand-border bg-brand-card px-6 py-16 text-center">
            <p className="font-playfair text-xl font-bold text-brand-dark">
              Koleksi sedang disiapkan
            </p>
            <p className="mx-auto mt-2 max-w-md font-sans text-xs font-light leading-relaxed text-brand-text">
              Produk baru akan segera tampil di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {products.map((product) => {
              const inStockVariantCount = product.variants.filter(
                (variant) => (stock[variant.id] ?? 0) > 0,
              ).length;
              const canOrder = product.orderable && product.hasVariants;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col border border-brand-border bg-brand-card transition-colors hover:border-brand-text"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden border-b border-brand-border bg-brand-bg"
                  >
                    <Image
                      src={productImageSrc(product.image)}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                    />
                    <span className="absolute left-3 top-3 border border-brand-border bg-brand-bg px-2 py-1 font-sans text-[8px] font-semibold uppercase tracking-[0.16em] text-brand-text">
                      {!canOrder
                        ? "Hubungi kami"
                        : inStockVariantCount > 0
                          ? `Stok hari ini · ${inStockVariantCount} varian`
                          : "Pre-order"}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-3 md:p-4">
                    <span className="mb-1 line-clamp-1 font-sans text-[8px] font-semibold uppercase tracking-[0.2em] text-brand-text">
                      {product.tagline}
                    </span>
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="line-clamp-2 font-playfair text-base font-bold leading-snug text-brand-dark md:text-lg">
                        {product.name}
                      </h3>
                    </Link>

                    <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                      <p className="font-mono text-[11px] text-brand-dark md:text-xs">
                        {priceLabel(product)}
                      </p>
                      {canOrder && (
                        <button
                          type="button"
                          onClick={() => setSheetProductId(product.id)}
                          aria-label={`Tambah ${product.name} ke keranjang`}
                          className="border border-brand-dark bg-brand-dark p-2 text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark"
                        >
                          <Plus size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {sheetProductId && (
        <AddProductSheet
          products={products}
          stock={stock}
          intent="PRE_ORDER"
          onlyProductId={sheetProductId}
          onClose={() => setSheetProductId(null)}
        />
      )}
    </section>
  );
}
