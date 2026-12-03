"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type BannerSlide = {
  id: string;
  imageUrl: string;
  title: string | null;
  subtitle: string | null;
};

/**
 * Slider banner beranda. Fallback aman: halaman tidak merender komponen ini
 * sama sekali kalau tidak ada banner aktif — bukan kotak kosong, bukan error.
 */
export default function BannerSlider({ banners }: { banners: BannerSlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = (next: number) => {
    const track = trackRef.current;

    if (!track) return;
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    setIndex(next);
  };

  // Autoplay 5 detik — berhenti saat hover/disentuh.
  useEffect(() => {
    if (paused || banners.length < 2) return;

    const timer = setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % banners.length;

        requestAnimationFrame(() => goTo(next));
        return next;
      });
    }, 5000);

    return () => clearInterval(timer);
  }, [paused, banners.length]);

  // Manual swipe tetap menyinkronkan dot.
  function handleScroll() {
    const track = trackRef.current;

    if (!track || track.clientWidth === 0) return;
    setIndex(Math.round(track.scrollLeft / track.clientWidth));
  }

  return (
    <section
      className="relative border-b border-brand-border bg-brand-card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex h-[36vh] max-h-[420px] min-h-[220px] w-full snap-x snap-mandatory overflow-x-auto md:h-[52vh] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {banners.map((banner, i) => (
          <div
            key={banner.id}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <Image
              src={banner.imageUrl}
              alt={banner.title || `Banner ${i + 1}`}
              fill
              priority={i === 0}
              className="object-cover"
              sizes="100vw"
            />
            {(banner.title || banner.subtitle) && (
              <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/70 via-brand-dark/10 to-transparent" />
            )}
            {(banner.title || banner.subtitle) && (
              <div className="absolute bottom-6 left-6 right-6 max-w-xl md:bottom-10 md:left-12">
                {banner.title && (
                  <h2 className="font-playfair text-2xl font-bold uppercase tracking-tight text-white drop-shadow md:text-4xl">
                    {banner.title}
                  </h2>
                )}
                {banner.subtitle && (
                  <p className="mt-2 font-sans text-xs font-light leading-relaxed text-white/90 md:text-sm">
                    {banner.subtitle}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {banners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Slide sebelumnya"
            onClick={() => goTo((index - 1 + banners.length) % banners.length)}
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 border border-brand-border bg-brand-bg/90 p-2 text-brand-dark transition-colors hover:bg-brand-dark hover:text-brand-bg md:block"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Slide berikutnya"
            onClick={() => goTo((index + 1) % banners.length)}
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 border border-brand-border bg-brand-bg/90 p-2 text-brand-dark transition-colors hover:bg-brand-dark hover:text-brand-bg md:block"
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((banner, i) => (
              <button
                key={banner.id}
                type="button"
                aria-label={`Ke slide ${i + 1}`}
                onClick={() => goTo(i)}
                className={`h-1.5 w-6 border transition-colors ${
                  i === index
                    ? "border-brand-bg bg-brand-bg"
                    : "border-brand-bg/50 bg-transparent hover:bg-brand-bg/50"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
