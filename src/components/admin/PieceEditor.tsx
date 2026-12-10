"use client";

import { useState } from "react";
import { Field, ImageField } from "@/components/admin/BundleEditor";
import { validatePiece, type Piece } from "@/data/pieces";
import { deleteImages, deletePiece, savePiece, uploadImage, type AdminDb } from "@/lib/admin-client";
import { processImage } from "@/lib/image-tools";

const input =
  "w-full rounded-md border border-paper/25 bg-paper/5 px-3 py-2.5 text-paper placeholder:text-paper/40 focus:border-gold";
const btnPrimary = "rounded-full bg-gold px-6 py-3 font-bold text-ink disabled:opacity-50";
const btnGhost = "rounded-full border border-paper/30 px-5 py-2.5 disabled:opacity-50";

type Props = {
  db: AdminDb;
  piece: Piece;
  all: Piece[];
  images: Map<string, string>;
  onClose: (changed: boolean) => void;
};

/** Nombor pilihan: kosong = null. */
const optNum = (v: string) => (v.trim() === "" ? null : Number(v));

export function PieceEditor({ db, piece, all, images, onClose }: Props) {
  const isNew = !piece.id;
  const [draft, setDraft] = useState<Piece>(piece);
  const [photo, setPhoto] = useState<string | undefined>(piece.image ? images.get(piece.image) : undefined);
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const set = <K extends keyof Piece>(k: K, v: Piece[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function pick(file: File) {
    setProcessing(true);
    setError("");
    try {
      // Foto baju preloved: latar dikekalkan (biasanya gambar sebenar atas lantai/penyangkut).
      const res = await processImage(file, { maxSide: 1400, removeBackground: false });
      setNewPhoto(res.dataUrl);
      setPhoto(res.dataUrl);
      set("image", null);
      setNote(`Gambar siap (${Math.round(res.bytes / 1024)} KB).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses gambar.");
    } finally {
      setProcessing(false);
    }
  }

  async function save() {
    const problem = validatePiece(draft);
    if (problem) return setError(problem);
    setSaving(true);
    setError("");
    let uploaded: string | null = null;
    try {
      let image = draft.image ?? null;
      if (newPhoto) image = uploaded = await uploadImage(db, newPhoto);
      await savePiece(db, { ...draft, image }, all);
      if (piece.image && piece.image !== image) await deleteImages(db, [piece.image]);
      onClose(true);
    } catch (e) {
      if (uploaded) await deleteImages(db, [uploaded]);
      setError(e instanceof Error ? e.message : "Gagal menyimpan. Cuba lagi.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Padam "${piece.name}" selama-lamanya? Tindakan ini tak boleh dibatalkan.`)) return;
    setSaving(true);
    try {
      await deletePiece(db, piece);
      onClose(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memadam.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-28">
      <button type="button" className="underline underline-offset-4" onClick={() => onClose(false)} disabled={saving}>
        Kembali ke senarai
      </button>
      <h1 className="mt-4 font-serif text-4xl font-black">{isNew ? "Helai baru" : draft.name || "Edit helai"}</h1>

      <form
        className="mt-8 flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <section className="rounded-xl border border-paper/20 p-4">
          <h2 className="text-lg font-bold">Foto</h2>
          <p className="mt-1 text-sm text-paper/60">Satu foto yang jelas. Gambar dimampatkan secara automatik.</p>
          {note && <p className="mt-2 text-sm text-gold" role="status">{note}</p>}
          <div className="mt-4">
            <ImageField
              label="foto"
              src={photo}
              busy={processing}
              onPick={(f) => void pick(f)}
              onClear={() => {
                setPhoto(undefined);
                setNewPhoto(null);
                set("image", null);
              }}
            />
          </div>
        </section>

        <Field label="Nama baju">
          <input className={input} value={draft.name} maxLength={80} required onChange={(e) => set("name", e.target.value)} placeholder="Contoh: Jaket denim trucker" />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Jenama (pilihan)">
            <input className={input} value={draft.brand} maxLength={40} onChange={(e) => set("brand", e.target.value)} placeholder="Contoh: Levi's" />
          </Field>
          <Field label="Saiz tag (pilihan)">
            <input className={input} value={draft.size} maxLength={20} onChange={(e) => set("size", e.target.value)} placeholder="Contoh: L" />
          </Field>
          <Field label="Pit to pit, inci (pilihan)">
            <input className={input} type="number" inputMode="decimal" min={1} max={99} step={0.5} value={draft.pit ?? ""} onChange={(e) => set("pit", optNum(e.target.value))} />
          </Field>
          <Field label="Panjang, inci (pilihan)">
            <input className={input} type="number" inputMode="decimal" min={1} max={99} step={0.5} value={draft.length ?? ""} onChange={(e) => set("length", optNum(e.target.value))} />
          </Field>
          <Field label="Keadaan (pilihan)" hint="Contoh: 9/10, ada kesan kotor kecil.">
            <input className={input} value={draft.condition} maxLength={40} onChange={(e) => set("condition", e.target.value)} />
          </Field>
          <Field label="Harga (RM)">
            <input className={input} type="number" inputMode="numeric" min={0} step={1} value={Number.isFinite(draft.price) ? draft.price : ""} onChange={(e) => set("price", e.target.value === "" ? NaN : Number(e.target.value))} />
          </Field>
        </div>
        <Field label="Nota (pilihan)" hint={`${draft.note.length}/300. Contoh: kecacatan, fabrik, tahun.`}>
          <textarea className={`${input} min-h-24`} value={draft.note} maxLength={300} onChange={(e) => set("note", e.target.value)} />
        </Field>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-paper/20 p-4">
          <input type="checkbox" className="mt-1" checked={draft.sold} onChange={(e) => set("sold", e.target.checked)} />
          <span>
            <span className="block font-semibold">Dah sold</span>
            <span className="block text-sm text-paper/60">Kekal di laman dengan label SOLD, butang order ditutup.</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-paper/20 p-4">
          <input type="checkbox" className="mt-1" checked={draft.hidden} onChange={(e) => set("hidden", e.target.checked)} />
          <span>
            <span className="block font-semibold">Sorok dari laman</span>
            <span className="block text-sm text-paper/60">Helai kekal dalam admin tapi pelanggan tak nampak.</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-md border border-red-400/60 bg-red-950/50 px-4 py-3 text-red-200">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={btnPrimary} disabled={saving || processing}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button type="button" className={btnGhost} onClick={() => onClose(false)} disabled={saving}>
            Batal
          </button>
          {!isNew && (
            <button type="button" className="ml-auto text-sm text-red-300 underline underline-offset-4" onClick={remove} disabled={saving}>
              Padam helai
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
