"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import {
  cartTotalQty,
  getCartSnapshot,
  parseCartSnapshot,
  subscribeCart,
} from "@/lib/cart-store";

/**
 * Navbar minimal: logo saja (arah marketplace home). Navigasi produk lewat
 * grid beranda, keranjang lewat FloatingCartBar, kontak lewat footer.
 */
export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const snapshot = useSyncExternalStore(subscribeCart, getCartSnapshot, () => "");
  const cartCount = cartTotalQty(parseCartSnapshot(snapshot));

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ease-in-out ${
        isScrolled
          ? "border-b border-brand-border bg-brand-bg/95 py-3 backdrop-blur-xl"
          : "bg-transparent py-5"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-3">
          <Link href="/" className="relative flex flex-col group">
            <Image
              src="/logo.png"
              alt="Logo"
              width={400}
              height={120}
              className="h-12 w-auto md:h-14"
              loading="eager"
            />
          </Link>
        </div>

        <Link
          href="/order"
          className="relative inline-flex items-center gap-2 border border-brand-dark bg-brand-dark px-3.5 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark md:px-5 md:py-2.5"
        >
          <ShoppingBag size={13} />
          Pesan
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center bg-brand-dark px-1 font-mono text-[9px] text-brand-bg">
              {cartCount}
            </span>
          )}
        </Link>
      </div>
    </nav>
  );
}
