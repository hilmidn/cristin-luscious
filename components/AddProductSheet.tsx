"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Minus, Plus } from "lucide-react";
import {
  getCartSnapshot,
  parseCartSnapshot,
  setCartQty,
  subscribeCart,
} from "@/lib/cart-store";
import { productImageSrc, type CatalogProduct } from "@/lib/catalog-types";

const MAX_WEB_QTY = 99;

/**
 * Sheet "Tambah Produk" — dipakai OrderFlow (/order) dan kartu produk di
 * beranda. Item langsung masuk keranjang; gerbang stok ("Pre-order only")
 * hanya aktif saat intent STOCK (pickup hari ini).
 */
export default function AddProductSheet({
  products,
  stock,
  intent,
  onlyProductId,
  onClose,
}: {
  products: CatalogProduct[];
  stock: Record<string, number>;
  /** Intent pemenuhan saat ini — gerbang stok hanya saat STOCK. */
  intent: "STOCK" | "PRE_ORDER";
  /** Optional: batasi daftar ke satu produk (dipakai kartu beranda). */
  onlyProductId?: string;
  onClose: () => void;
}) {
  const snapshot = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    () => "",
  );
  const cart = useMemo(() => parseCartSnapshot(snapshot), [snapshot]);

  const pickupToday = intent === "STOCK";
  const visibleProducts = onlyProductId
    ? products.filter((product) => product.id === onlyProductId)
    : products;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-brand-dark/40 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto border border-brand-border bg-brand-bg sm:max-h-[90vh]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between border-b border-brand-border bg-brand-bg px-5 py-4">
          <h3 className="font-playfair text-lg font-bold uppercase tracking-tight text-brand-dark">
            Tambah Produk
          </h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 text-brand-text transition-colors hover:text-brand-dark"
          >
            ✕
          </button>
        </div>

        {/* Daftar produk */}
        <div>
          {visibleProducts.length === 0 && (
            <p className="px-5 py-10 text-center font-sans text-[11px] text-brand-text">
              Belum ada produk yang bisa dipesan online.
            </p>
          )}

          {visibleProducts.map((product) => (
            <div
              key={product.id}
              className="border-b border-brand-border last:border-b-0"
            >
              <div className="flex items-center gap-3 border-b border-brand-border bg-brand-card px-4 py-3">
                <span
                  className="h-10 w-10 shrink-0 border border-brand-border bg-brand-bg bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${productImageSrc(product.image)})`,
                  }}
                />
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-dark">
                  {product.name}
                </p>
              </div>

              <div className="divide-y divide-brand-border">
                {product.variants.map((variant) => {
                  const qty = cart[variant.id] ?? 0;
                  const sisa = stock[variant.id] ?? 0;

                  return (
                    <div
                      key={variant.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-semibold text-brand-dark">
                          {variant.name}
                        </p>
                        <p className="font-mono text-[10px] text-brand-text">
                          {variant.price ?? "Harga menyusul"}
                          {sisa > 0
                            ? ` · stok hari ini ${sisa}`
                            : " · pre-order tersedia"}
                        </p>
                      </div>

                      {qty === 0 ? (
                        <button
                          onClick={() => setCartQty(variant.id, 1)}
                          disabled={pickupToday && sisa === 0}
                          title={
                            pickupToday && sisa === 0
                              ? "Hanya via pre-order — pilih jalur Pre-order untuk menambah"
                              : undefined
                          }
                          className="shrink-0 border border-brand-dark bg-brand-dark px-3.5 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark disabled:cursor-not-allowed disabled:border-brand-border disabled:bg-transparent disabled:text-brand-muted"
                        >
                          {pickupToday && sisa === 0
                            ? "Pre-order only"
                            : "Tambah"}
                        </button>
                      ) : (
                        <div className="flex shrink-0 items-center border border-brand-border bg-brand-card">
                          <button
                            onClick={() => setCartQty(variant.id, qty - 1)}
                            aria-label="Kurangi"
                            className="px-2.5 py-2 text-brand-text transition-colors hover:text-brand-dark"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-semibold text-brand-dark">
                            {qty}
                          </span>
                          <button
                            onClick={() => setCartQty(variant.id, qty + 1)}
                            disabled={
                              qty >= MAX_WEB_QTY || (pickupToday && qty >= sisa)
                            }
                            title={
                              pickupToday && qty >= sisa
                                ? "Maksimum stok hari ini"
                                : undefined
                            }
                            aria-label="Tambah"
                            className="px-2.5 py-2 text-brand-text transition-colors hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 border-t border-brand-border bg-brand-bg px-5 py-4">
          <button
            onClick={onClose}
            className="w-full border border-brand-dark bg-brand-dark px-5 py-3.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark"
          >
            Selesai
          </button>
          <p className="mt-2 text-center font-sans text-[10px] text-brand-text">
            Item langsung masuk keranjang.
          </p>
        </div>
      </div>
    </div>
  );
}
