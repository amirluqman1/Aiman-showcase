"use client";

import { useRef, useState } from "react";
import { BundleVisual } from "@/components/BundleVisual";
import { THEMES, themeKeys, withDefaultsFor, type Bundle } from "@/data/bundles";
import {
  deleteBundle,
  deleteImages,
  imageIdsOf,
  saveBundle,
  uploadImage,
  validateBundle,
  type AdminDb,
} from "@/lib/admin-client";
import { withPhotos } from "@/lib/bundles-store";
import { processImage } from "@/lib/image-tools";
import { bundleHref } from "@/lib/site";

const input =
  "w-full rounded-md border border-paper/25 bg-paper/5 px-3 py-2.5 text-paper placeholder:text-paper/40 focus:border-gold";
const btnPrimary = "rounded-full bg-gold px-6 py-3 font-bold text-ink disabled:opacity-50";
const btnGhost = "rounded-full border border-paper/30 px-5 py-2.5 disabled:opacity-50";

type Props = {
  db: AdminDb;
  bundle: Bundle;
  all: Bundle[];
  images: Map<string, string>;
  onClose: (changed: boolean) => void;
};

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-paper/55">{hint}</span>}
    </label>
  );
}

export function ImageField({
  label,
  src,
  busy,
  onPick,
  onClear,
}: {
  label: string;
  src?: string;
  busy: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-3">
      <div
        className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-md border border-paper/20 bg-paper/10"
        aria-hidden="true"
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- pratonton data URL
          <img src={src} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="text-xs text-paper/40">Tiada</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} disabled={busy} onClick={() => ref.current?.click()}>
          {busy ? "Memproses..." : src ? `Tukar ${label}` : `Pilih ${label}`}
        </button>
        {src && (
          <button type="button" className={btnGhost} disabled={busy} onClick={onClear}>
            Buang
          </button>
        )}
        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={label}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onPick(f);
          }}
        />
      </div>
    </div>
  );
}

export function BundleEditor({ db, bundle, all, images, onClose }: Props) {
  const isNew = !bundle.id;
  const [draft, setDraft] = useState<Bundle>(() => withDefaultsFor(bundle));
  const [perksText, setPerksText] = useState(bundle.perks.join("\n"));
  const [pending, setPending] = useState<Map<string, string>>(new Map());
  const [removeBg, setRemoveBg] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const counter = useRef(0);

  const preview = (ref?: string | null) => (ref ? (pending.get(ref) ?? images.get(ref)) : undefined);
  const set = <K extends keyof Bundle>(k: K, v: Bundle[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setItem = (i: number, patch: Partial<Bundle["items"][number]>) =>
    setDraft((d) => ({ ...d, items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  async function pickImage(key: string, file: File, maxSide: number, apply: (token: string) => void) {
    setProcessing(key);
    setError("");
    setNote("");
    try {
      const res = await processImage(file, { maxSide, removeBackground: removeBg });
      const token = `pending:${++counter.current}`;
      setPending((m) => new Map(m).set(token, res.dataUrl));
      apply(token);
      setNote(
        res.removedBackground
          ? `Gambar siap (${Math.round(res.bytes / 1024)} KB). Latar putih dibuang.`
          : `Gambar siap (${Math.round(res.bytes / 1024)} KB).`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses gambar.");
    } finally {
      setProcessing(null);
    }
  }

  const current = (): Bundle => ({
    ...draft,
    perks: perksText.split("\n").map((p) => p.trim()).filter(Boolean),
  });

  async function save() {
    const toSave = current();
    const problem = validateBundle(toSave);
    if (problem) return setError(problem);
    setSaving(true);
    setError("");
    const uploaded = new Map<string, string>();
    try {
      const ensure = async (ref?: string | null) => {
        if (!ref || !ref.startsWith("pending:")) return ref ?? null;
        const done = uploaded.get(ref);
        if (done) return done;
        const data = pending.get(ref);
        if (!data) return null;
        const id = await uploadImage(db, data);
        uploaded.set(ref, id);
        return id;
      };
      const final: Bundle = {
        ...toSave,
        mainImage: await ensure(toSave.mainImage),
        items: await Promise.all(toSave.items.map(async (it) => ({ ...it, image: await ensure(it.image) }))),
      };
      await saveBundle(db, final, all);
      const after = new Set(imageIdsOf(final));
      await deleteImages(db, imageIdsOf(bundle).filter((id) => !after.has(id)));
      onClose(true);
    } catch (e) {
      await deleteImages(db, [...uploaded.values()]);
      setError(e instanceof Error ? e.message : "Gagal menyimpan. Cuba lagi.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Padam bundle "${bundle.name}" selama-lamanya? Tindakan ini tak boleh dibatalkan.`)) return;
    setSaving(true);
    setError("");
    try {
      await deleteBundle(db, bundle);
      onClose(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memadam.");
      setSaving(false);
    }
  }

  const previewBundle = withPhotos(
    { ...current(), mainImage: draft.mainImage },
    new Map<string, string>([...images, ...pending]),
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-28">
      <button type="button" className="underline underline-offset-4" onClick={() => onClose(false)} disabled={saving}>
        Kembali ke senarai
      </button>
      <h1 className="mt-4 font-serif text-4xl font-black">{isNew ? "Bundle baru" : draft.name || "Edit bundle"}</h1>
      {!isNew && bundle.slug && (
        <a href={bundleHref(bundle.slug)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm underline underline-offset-4">
          Lihat di laman
        </a>
      )}

      <form
        className="mt-8 flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label="Nama bundle">
          <input className={input} value={draft.name} maxLength={80} required onChange={(e) => set("name", e.target.value)} placeholder="Contoh: Noir Signature Set" />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Jenis</legend>
          <div className="flex gap-3">
            {(["premium", "standard"] as const).map((t) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="tier" className="peer sr-only" checked={draft.tier === t} onChange={() => set("tier", t)} />
                <span className="inline-flex rounded-full border border-paper/30 px-5 py-2.5 peer-checked:border-gold peer-checked:bg-gold peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold">
                  {t === "premium" ? "Premium (showcase)" : "Bundle harian"}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Harga bundle (RM)">
            <input className={input} type="number" inputMode="numeric" min={0} step={1} value={Number.isFinite(draft.price) ? draft.price : ""} onChange={(e) => set("price", e.target.value === "" ? NaN : Number(e.target.value))} />
          </Field>
          <Field label="Harga kalau beli satu-satu (RM)" hint="Dipaparkan sebagai harga coret. Biar 0 kalau tak mahu tunjuk.">
            <input className={input} type="number" inputMode="numeric" min={0} step={1} value={Number.isFinite(draft.compareAt) ? draft.compareAt : ""} onChange={(e) => set("compareAt", e.target.value === "" ? NaN : Number(e.target.value))} />
          </Field>
        </div>

        <Field label="Label (pilihan)" hint="Contoh: Terhad, Edisi Raya, Paling laris.">
          <input className={input} value={draft.badge ?? ""} maxLength={30} onChange={(e) => set("badge", e.target.value)} />
        </Field>
        <Field label="Tagline" hint={`${draft.tagline.length}/160`}>
          <input className={input} value={draft.tagline} maxLength={160} onChange={(e) => set("tagline", e.target.value)} />
        </Field>
        <Field label="Penerangan" hint={`${draft.description.length}/600`}>
          <textarea className={`${input} min-h-28`} value={draft.description} maxLength={600} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="Kelebihan (satu baris setiap satu)">
          <textarea className={`${input} min-h-24`} value={perksText} onChange={(e) => setPerksText(e.target.value)} placeholder={"Fabrik premium\nGift box percuma"} />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Tema warna</legend>
          <div className="flex flex-wrap gap-2">
            {themeKeys.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={draft.theme === k}
                onClick={() => set("theme", k)}
                className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${draft.theme === k ? "border-gold bg-paper/15" : "border-paper/25"}`}
              >
                <span className="h-4 w-4 rounded-full" style={{ background: THEMES[k].inner }} aria-hidden="true" />
                {THEMES[k].label}
              </button>
            ))}
          </div>
        </fieldset>

        <section className="rounded-xl border border-paper/20 p-4">
          <h2 className="text-lg font-bold">Gambar</h2>
          <p className="mt-1 text-sm text-paper/60">
            Gambar dimampatkan secara automatik. Gambar berlatar putih akan dibuang latarnya supaya sesuai atas latar gelap.
          </p>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} />
            Buang latar putih secara automatik
          </label>
          {note && <p className="mt-2 text-sm text-gold" role="status">{note}</p>}

          <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_140px]">
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-sm font-semibold">Gambar utama (semua item bersama)</p>
                <ImageField
                  label="gambar utama"
                  src={preview(draft.mainImage)}
                  busy={processing === "main"}
                  onPick={(f) => pickImage("main", f, 1400, (t) => set("mainImage", t))}
                  onClear={() => set("mainImage", null)}
                />
              </div>
            </div>
            <BundleVisual bundle={previewBundle} className="hidden w-[140px] rounded-md sm:block" compact />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold">Item dalam bundle</h2>
          <p className="mt-1 text-sm text-paper/60">Maksimum 8 item. Gambar setiap item muncul sebagai bahan terapung di hero.</p>
          <ul className="mt-4 flex flex-col gap-4">
            {draft.items.map((it, i) => (
              <li key={i} className="rounded-xl border border-paper/20 p-4">
                <div className="grid grid-cols-[1fr_88px] gap-3">
                  <Field label={`Item ${i + 1}`}>
                    <input className={input} value={it.name} maxLength={60} onChange={(e) => setItem(i, { name: e.target.value })} placeholder="Contoh: Kemeja cotton premium" />
                  </Field>
                  <Field label="Bilangan">
                    <input className={input} type="number" inputMode="numeric" min={1} max={99} value={Number.isFinite(it.qty) ? it.qty : ""} onChange={(e) => setItem(i, { qty: e.target.value === "" ? NaN : Number(e.target.value) })} />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <ImageField
                    label="gambar"
                    src={preview(it.image)}
                    busy={processing === `item-${i}`}
                    onPick={(f) => pickImage(`item-${i}`, f, 800, (t) => setItem(i, { image: t }))}
                    onClear={() => setItem(i, { image: null })}
                  />
                  {draft.items.length > 1 && (
                    <button
                      type="button"
                      className="text-sm underline underline-offset-4"
                      onClick={() => setDraft((d) => ({ ...d, items: d.items.filter((_, j) => j !== i) }))}
                    >
                      Buang item
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {draft.items.length < 8 && (
            <button type="button" className={`${btnGhost} mt-4`} onClick={() => setDraft((d) => ({ ...d, items: [...d.items, { name: "", qty: 1, image: null }] }))}>
              Tambah item
            </button>
          )}
        </section>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-paper/20 p-4">
          <input type="checkbox" className="mt-1" checked={!!draft.hidden} onChange={(e) => set("hidden", e.target.checked)} />
          <span>
            <span className="block font-semibold">Sorok dari laman</span>
            <span className="block text-sm text-paper/60">Bundle kekal dalam admin tapi pelanggan tak nampak.</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-md border border-red-400/60 bg-red-950/50 px-4 py-3 text-red-200">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={btnPrimary} disabled={saving || processing !== null}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button type="button" className={btnGhost} onClick={() => onClose(false)} disabled={saving}>
            Batal
          </button>
          {!isNew && (
            <button type="button" className="ml-auto text-sm text-red-300 underline underline-offset-4" onClick={remove} disabled={saving}>
              Padam bundle
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
