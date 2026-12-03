"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import ImageUploader from "@/components/admin/ImageUploader";
import { MoreVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Banner } from "@/generated/prisma/client";
import {
  createBannerAction,
  deleteBannerAction,
  updateBannerAction,
  type SimpleActionResult,
} from "@/app/admin/(panel)/banners/actions";

type FormState = {
  id: string | null;
  imageUrl: string;
  title: string;
  subtitle: string;
  sortOrder: string;
  isActive: boolean;
};

const EMPTY_FORM: FormState = {
  id: null,
  imageUrl: "",
  title: "",
  subtitle: "",
  sortOrder: "0",
  isActive: true,
};

function toForm(banner: Banner): FormState {
  return {
    id: banner.id,
    imageUrl: banner.imageUrl,
    title: banner.title ?? "",
    subtitle: banner.subtitle ?? "",
    sortOrder: String(banner.sortOrder),
    isActive: banner.isActive,
  };
}

export function BannersClient({ banners }: { banners: Banner[] }) {
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const openAdd = useCallback(() => {
    setError(null);
    setForm({ ...EMPTY_FORM });
  }, []);

  const openEdit = useCallback((banner: Banner) => {
    setError(null);
    setOpenMenuId(null);
    setForm(toForm(banner));
  }, []);

  async function handleSubmit() {
    if (!form) return;

    setIsPending(true);
    setError(null);

    const input = {
      imageUrl: form.imageUrl,
      title: form.title || null,
      subtitle: form.subtitle || null,
      sortOrder: Number.parseInt(form.sortOrder, 10) || 0,
      isActive: form.isActive,
    };

    const result: SimpleActionResult = form.id
      ? await updateBannerAction(form.id, input)
      : await createBannerAction(input);

    setIsPending(false);

    if (result.ok) {
      setForm(null);
    } else {
      setError(result.error);
    }
  }

  async function handleDelete(id: string) {
    setOpenMenuId(null);

    if (!window.confirm("Hapus banner ini? Slide langsung hilang dari beranda.")) {
      return;
    }

    setIsPending(true);
    const result = await deleteBannerAction(id);
    setIsPending(false);

    if (!result.ok) {
      setError(result.error);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-brand-text">
          {banners.length} banner
        </p>
        <button
          type="button"
          onClick={openAdd}
          disabled={isPending}
          className="inline-flex items-center gap-2 border border-brand-dark bg-brand-dark px-4 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark disabled:opacity-60"
        >
          <Plus size={12} />
          Tambah Banner
        </button>
      </div>

      {error && !form && (
        <div className="mb-4 border border-brand-dark bg-brand-card px-4 py-3 font-sans text-[11px] text-brand-dark">
          {error}
        </div>
      )}

      {banners.length === 0 ? (
        <div className="border border-brand-border bg-brand-card px-6 py-12 text-center">
          <p className="font-playfair text-lg text-brand-dark">
            Belum ada banner
          </p>
          <p className="mt-2 font-sans text-[10px] leading-relaxed text-brand-text">
            Beranda tetap tampil normal — bagian banner hanya muncul setelah
            ada slide aktif.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-brand-border bg-brand-card">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-brand-border">
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Gambar
                </th>
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Judul / Sub
                </th>
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Urutan
                </th>
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {banners.map((banner) => (
                <tr
                  key={banner.id}
                  className={`border-b border-brand-border last:border-b-0 ${
                    banner.isActive ? "" : "bg-brand-bg/60 opacity-60"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="relative h-12 w-20 overflow-hidden border border-brand-border bg-brand-bg">
                      {banner.imageUrl ? (
                        <Image
                          src={banner.imageUrl}
                          alt={banner.title || "Banner"}
                          fill
                          unoptimized
                          className="object-cover"
                          sizes="80px"
                        />
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-sans text-[11px] font-semibold text-brand-dark">
                      {banner.title || <span className="text-brand-muted">— tanpa judul —</span>}
                    </p>
                    {banner.subtitle && (
                      <p className="mt-0.5 font-sans text-[9px] text-brand-text">
                        {banner.subtitle}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-brand-dark">
                    {banner.sortOrder}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block border px-2 py-1 font-sans text-[8px] font-bold uppercase tracking-[0.18em] ${
                        banner.isActive
                          ? "border-brand-dark bg-brand-dark text-brand-bg"
                          : "border-brand-border text-brand-text"
                      }`}
                    >
                      {banner.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowMenu
                      banner={banner}
                      open={openMenuId === banner.id}
                      onToggle={() =>
                        setOpenMenuId(openMenuId === banner.id ? null : banner.id)
                      }
                      onEdit={() => openEdit(banner)}
                      onDelete={() => handleDelete(banner.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <BannerFormSheet
          form={form}
          setForm={setForm}
          error={error}
          isPending={isPending}
          onSubmit={handleSubmit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

function RowMenu({
  banner,
  open,
  onToggle,
  onEdit,
  onDelete,
}: {
  banner: Banner;
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;

    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();

      if (rect) {
        setPos({
          top: rect.bottom + 6,
          left: Math.min(rect.left, window.innerWidth - 160),
        });
      }
    }

    place();

    function onDocClick(event: MouseEvent) {
      if (
        !buttonRef.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      ) {
        onToggle();
      }
    }

    window.addEventListener("scroll", onToggle, true);
    window.addEventListener("resize", onToggle);
    document.addEventListener("mousedown", onDocClick);

    return () => {
      window.removeEventListener("scroll", onToggle, true);
      window.removeEventListener("resize", onToggle);
      document.removeEventListener("mousedown", onDocClick);
    };
  }, [open, onToggle]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={onToggle}
        aria-label={`Aksi banner ${banner.title || banner.id}`}
        className="border border-transparent p-1.5 text-brand-text transition-colors hover:border-brand-border hover:text-brand-dark"
      >
        <MoreVertical size={14} />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-40 border border-brand-border bg-brand-card shadow-lg"
        >
          <button
            type="button"
            onClick={onEdit}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-dark transition-colors hover:bg-brand-bg"
          >
            <Pencil size={11} />
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="flex w-full items-center gap-2 border-t border-brand-border px-3 py-2.5 text-left font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-red-700 transition-colors hover:bg-brand-bg"
          >
            <Trash2 size={11} />
            Hapus
          </button>
        </div>
      )}
    </>
  );
}

function BannerFormSheet({
  form,
  setForm,
  error,
  isPending,
  onSubmit,
  onClose,
}: {
  form: FormState;
  setForm: (form: FormState) => void;
  error: string | null;
  isPending: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-dark/40 sm:items-center">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-brand-border bg-brand-bg p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-playfair text-xl text-brand-dark">
            {form.id ? "Edit Banner" : "Tambah Banner"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1 text-brand-text transition-colors hover:text-brand-dark"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <ImageUploader
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            label="Gambar slide"
            hint="Rasio lebar (mis. 16:6 atau 16:9) — tampil full-width di beranda."
          />

          <div>
            <label className="mb-1.5 block font-sans text-[8px] font-bold uppercase tracking-[0.22em] text-brand-text">
              Judul (opsional)
            </label>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Promo Lebaran"
              className="w-full border border-brand-border bg-brand-bg px-3 py-2 font-sans text-[11px] text-brand-dark outline-none transition-colors placeholder:text-brand-muted focus:border-brand-dark"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-sans text-[8px] font-bold uppercase tracking-[0.22em] text-brand-text">
              Sub-judul (opsional)
            </label>
            <input
              value={form.subtitle}
              onChange={(event) =>
                setForm({ ...form, subtitle: event.target.value })
              }
              placeholder="Diskon 20% semua cheesecake"
              className="w-full border border-brand-border bg-brand-bg px-3 py-2 font-sans text-[11px] text-brand-dark outline-none transition-colors placeholder:text-brand-muted focus:border-brand-dark"
            />
          </div>

          <div className="flex items-end gap-4">
            <div className="w-28">
              <label className="mb-1.5 block font-sans text-[8px] font-bold uppercase tracking-[0.22em] text-brand-text">
                Urutan
              </label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(event) =>
                  setForm({ ...form, sortOrder: event.target.value })
                }
                className="w-full border border-brand-border bg-brand-bg px-3 py-2 font-mono text-[11px] text-brand-dark outline-none transition-colors focus:border-brand-dark"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 pb-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm({ ...form, isActive: event.target.checked })
                }
                className="accent-[#1c1b19]"
              />
              <span className="font-sans text-[10px] uppercase tracking-[0.16em] text-brand-dark">
                Aktif
              </span>
            </label>
          </div>

          {error && (
            <div className="border border-brand-dark bg-brand-card px-4 py-3 font-sans text-[11px] text-brand-dark">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="border border-brand-border px-4 py-2.5 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-text transition-colors hover:text-brand-dark"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onSubmit}
              disabled={isPending || !form.imageUrl.trim()}
              className="inline-flex items-center gap-2 border border-brand-dark bg-brand-dark px-5 py-2.5 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark disabled:cursor-not-allowed disabled:border-brand-border disabled:bg-transparent disabled:text-brand-muted"
            >
              {isPending ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
