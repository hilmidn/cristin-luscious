"use client";

import { useEffect, useRef, useState } from "react";
import { MoreVertical, Plus, Trash2, X } from "lucide-react";
import {
  createOrderClosureAction,
  deleteOrderClosureAction,
  type SimpleActionResult,
} from "@/app/admin/(panel)/closures/actions";
import { dateKeyLabel } from "@/lib/order-types";

export type ClosureRow = {
  id: string;
  startDate: string;
  endDate: string;
  reason: string | null;
};

const EMPTY_FORM = { from: "", to: "", reason: "" };

export function ClosuresClient({ closures }: { closures: ClosureRow[] }) {
  const [form, setForm] = useState<typeof EMPTY_FORM | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  async function handleSubmit() {
    if (!form) return;

    setIsPending(true);
    setError(null);

    const result: SimpleActionResult = await createOrderClosureAction(
      form.from,
      form.to,
      form.reason,
    );

    setIsPending(false);

    if (result.ok) {
      setForm(null);
    } else {
      setError(result.error);
    }
  }

  async function handleDelete(id: string) {
    setOpenMenuId(null);

    if (!window.confirm("Hapus tanggal tutup ini? Web langsung bisa menerima pre-order tanggal tersebut lagi.")) {
      return;
    }

    setIsPending(true);
    const result = await deleteOrderClosureAction(id);
    setIsPending(false);

    if (!result.ok) {
      setError(result.error);
    }
  }

  const inputClass =
    "w-full border border-brand-border bg-brand-bg px-3 py-2 font-sans text-[11px] text-brand-dark outline-none transition-colors focus:border-brand-dark";
  const labelClass =
    "mb-1.5 block font-sans text-[8px] font-bold uppercase tracking-[0.22em] text-brand-text";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-brand-text">
          {closures.length} rentang tutup
        </p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setForm({ ...EMPTY_FORM });
          }}
          disabled={isPending}
          className="inline-flex items-center gap-2 border border-brand-dark bg-brand-dark px-4 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark disabled:opacity-60"
        >
          <Plus size={12} />
          Tambah Tutup
        </button>
      </div>

      {error && !form && (
        <div className="mb-4 border border-brand-dark bg-brand-card px-4 py-3 font-sans text-[11px] text-brand-dark">
          {error}
        </div>
      )}

      {closures.length === 0 ? (
        <div className="border border-brand-border bg-brand-card px-6 py-12 text-center">
          <p className="font-playfair text-lg text-brand-dark">
            Belum ada tanggal tutup
          </p>
          <p className="mt-2 font-sans text-[10px] leading-relaxed text-brand-text">
            Web menerima pre-order untuk semua tanggal sesuai aturan H+3.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-brand-border bg-brand-card">
          <table className="w-full min-w-[480px] text-left">
            <thead>
              <tr className="border-b border-brand-border">
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Rentang
                </th>
                <th className="px-4 py-3 font-sans text-[8px] font-bold uppercase tracking-[0.24em] text-brand-text">
                  Alasan
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {closures.map((closure) => {
                return (
                  <tr
                    key={closure.id}
                    className="border-b border-brand-border last:border-b-0"
                  >
                    <td className="px-4 py-3 font-sans text-[11px] font-semibold text-brand-dark">
                      {closure.startDate === closure.endDate
                        ? dateKeyLabel(closure.startDate)
                        : `${dateKeyLabel(closure.startDate)} – ${dateKeyLabel(closure.endDate)}`}
                    </td>
                    <td className="px-4 py-3 font-sans text-[11px] text-brand-text">
                      {closure.reason || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowMenu
                        open={openMenuId === closure.id}
                        onToggle={() =>
                          setOpenMenuId(openMenuId === closure.id ? null : closure.id)
                        }
                        onDelete={() => handleDelete(closure.id)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-dark/40 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-brand-border bg-brand-bg p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-playfair text-xl text-brand-dark">
                Tambah Tanggal Tutup
              </h2>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Tutup"
                className="p-1 text-brand-text transition-colors hover:text-brand-dark"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={labelClass}>Dari</label>
                  <input
                    type="date"
                    value={form.from}
                    onChange={(event) =>
                      setForm({ ...form, from: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="flex-1">
                  <label className={labelClass}>Sampai</label>
                  <input
                    type="date"
                    value={form.to}
                    onChange={(event) =>
                      setForm({ ...form, to: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Alasan{" "}
                  <span className="font-normal tracking-normal text-brand-muted">
                    (opsional)
                  </span>
                </label>
                <input
                  value={form.reason}
                  onChange={(event) =>
                    setForm({ ...form, reason: event.target.value })
                  }
                  placeholder="Libur Idulfitri"
                  maxLength={120}
                  className={inputClass}
                />
              </div>

              {error && (
                <div className="border border-brand-dark bg-brand-card px-4 py-3 font-sans text-[11px] text-brand-dark">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className="border border-brand-border px-4 py-2.5 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-text transition-colors hover:text-brand-dark"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending || !form.from || !form.to}
                  className="inline-flex items-center gap-2 border border-brand-dark bg-brand-dark px-5 py-2.5 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-bg transition-colors hover:bg-transparent hover:text-brand-dark disabled:cursor-not-allowed disabled:border-brand-border disabled:bg-transparent disabled:text-brand-muted"
                >
                  {isPending ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RowMenu({
  open,
  onToggle,
  onDelete,
}: {
  open: boolean;
  onToggle: () => void;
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
        aria-label="Aksi tanggal tutup"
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
            onClick={onDelete}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-red-700 transition-colors hover:bg-brand-bg"
          >
            <Trash2 size={11} />
            Hapus
          </button>
        </div>
      )}
    </>
  );
}
