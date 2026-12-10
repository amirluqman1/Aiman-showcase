// Sambungan ke Neon untuk panel admin: log masuk (Neon Auth) dan tulis data (Data API).
// SDK dimuat secara dinamik supaya ia hanya masuk dalam halaman /admin/, bukan laman awam.
// Keselamatan ada dalam pangkalan data (row-level security, lihat db/schema.sql); halaman ini tak pegang rahsia.

import type { createClient } from "@neon/neon-js";
import { slugify, type Bundle } from "@/data/bundles";
import { PIECE_COLUMNS, rowToPiece, validatePiece, type Piece, type PieceRow } from "@/data/pieces";
import { BUNDLE_COLUMNS, rowToBundle, type BundleRow } from "@/lib/bundles-store";
import { backend } from "@/lib/backend";

export type AdminDb = ReturnType<typeof createClient>;

let dbPromise: Promise<AdminDb> | null = null;

export function getDb(): Promise<AdminDb> {
  dbPromise ??= import("@neon/neon-js").then((m) =>
    m.createClient({ auth: { url: backend.authUrl }, dataApi: { url: backend.dataApiUrl } }),
  );
  return dbPromise;
}

type DbError = { message?: string; code?: string; status?: number } | null | undefined;

function fail(error: DbError, fallback: string): never {
  throw new Error(error?.message ? `${fallback} (${error.message})` : fallback);
}

export async function listBundles(db: AdminDb): Promise<Bundle[]> {
  const { data, error } = await db.from("bundles").select(BUNDLE_COLUMNS).order("sort_order", { ascending: true });
  if (error) fail(error, "Gagal memuatkan bundle.");
  return ((data ?? []) as unknown as BundleRow[]).map(rowToBundle);
}

/** Muat gambar mengikut ID (kumpulan kecil supaya jawapan tak terlalu besar). */
export async function fetchImages(db: AdminDb, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 3) {
    const { data, error } = await db
      .from("bundle_images")
      .select("id,data")
      .in("id", ids.slice(i, i + 3));
    if (error) fail(error, "Gagal memuatkan gambar.");
    for (const r of (data ?? []) as unknown as { id: string; data: string }[]) out.set(r.id, r.data);
  }
  return out;
}

export async function uploadImage(db: AdminDb, dataUrl: string): Promise<string> {
  const { data, error } = await db.from("bundle_images").insert({ data: dataUrl }).select("id").single();
  if (error || !data) fail(error, "Gagal menyimpan gambar.");
  return (data as unknown as { id: string }).id;
}

/** Padam gambar yang tak dipakai lagi. Gagal pun tak apa (hanya membazir ruang), jadi tak dilontar. */
export async function deleteImages(db: AdminDb, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await db.from("bundle_images").delete().in("id", ids);
  if (error) console.warn("[admin] gagal padam gambar lama:", error.message);
}

export function imageIdsOf(b: Bundle): string[] {
  const ids = b.items.map((i) => i.image).filter((x): x is string => !!x);
  if (b.mainImage) ids.push(b.mainImage);
  return ids;
}

function toRow(b: Bundle) {
  return {
    name: b.name.trim(),
    tagline: b.tagline.trim(),
    description: b.description.trim(),
    tier: b.tier,
    price: Math.round(b.price),
    compare_at: Math.round(b.compareAt),
    badge: b.badge?.trim() ? b.badge.trim() : null,
    theme: b.theme,
    perks: b.perks.map((p) => p.trim()).filter(Boolean),
    items: b.items
      .filter((i) => i.name.trim())
      .map((i) => ({ name: i.name.trim(), qty: Math.max(1, Math.round(i.qty)), image: i.image ?? null })),
    main_image: b.mainImage ?? null,
    hidden: !!b.hidden,
    sort_order: b.sortOrder,
  };
}

/** Semak sebelum simpan. Pulangkan mesej ralat dalam Bahasa Melayu, atau null kalau sah. */
export function validateBundle(b: Bundle): string | null {
  if (!b.name.trim()) return "Isi nama bundle.";
  if (b.name.trim().length > 80) return "Nama terlalu panjang (maksimum 80 aksara).";
  if (b.tagline.length > 160) return "Tagline terlalu panjang (maksimum 160 aksara).";
  if (b.description.length > 600) return "Penerangan terlalu panjang (maksimum 600 aksara).";
  if (b.badge && b.badge.trim().length > 30) return "Label terlalu panjang (maksimum 30 aksara).";
  if (!Number.isFinite(b.price) || b.price < 0) return "Harga mesti nombor dan tak boleh negatif.";
  if (!Number.isFinite(b.compareAt) || b.compareAt < 0) return "Harga coret mesti nombor dan tak boleh negatif.";
  const items = b.items.filter((i) => i.name.trim());
  if (items.length === 0) return "Tambah sekurang-kurangnya satu item dalam bundle.";
  if (items.length > 8) return "Maksimum 8 item dalam satu bundle.";
  if (items.some((i) => !Number.isFinite(i.qty) || i.qty < 1 || i.qty > 99)) return "Kuantiti item mesti antara 1 dan 99.";
  return null;
}

export async function saveBundle(db: AdminDb, b: Bundle, all: Bundle[]): Promise<void> {
  const problem = validateBundle(b);
  if (problem) throw new Error(problem);

  if (b.id) {
    const { data, error } = await db.from("bundles").update(toRow(b)).eq("id", b.id).select("id");
    if (error) fail(error, "Gagal menyimpan bundle.");
    if (!data?.length) throw new Error("Tiada kebenaran untuk mengubah bundle ini. Log masuk semula.");
    return;
  }

  // Bundle baru: jana slug unik daripada nama, letak di hujung senarai.
  const base = slugify(b.name) || "bundle";
  const taken = new Set(all.map((x) => x.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`.slice(0, 60);
  const sortOrder = all.reduce((m, x) => Math.max(m, x.sortOrder), 0) + 10;
  const { error } = await db.from("bundles").insert({ ...toRow({ ...b, sortOrder }), slug });
  if (error) fail(error, "Gagal menambah bundle.");
}

export async function deleteBundle(db: AdminDb, b: Bundle): Promise<void> {
  if (!b.id) return;
  const { data, error } = await db.from("bundles").delete().eq("id", b.id).select("id");
  if (error) fail(error, "Gagal memadam bundle.");
  if (!data?.length) throw new Error("Tiada kebenaran untuk memadam bundle ini.");
  await deleteImages(db, imageIdsOf(b));
}

export async function setHidden(db: AdminDb, b: Bundle, hidden: boolean): Promise<void> {
  if (!b.id) return;
  const { data, error } = await db.from("bundles").update({ hidden }).eq("id", b.id).select("id");
  if (error) fail(error, "Gagal menyimpan.");
  if (!data?.length) throw new Error("Tiada kebenaran untuk mengubah bundle ini.");
}

/** Tukar kedudukan dua bundle bersebelahan dengan menukar `sort_order` mereka. */
export async function swapOrder(db: AdminDb, a: Bundle, b: Bundle): Promise<void> {
  if (!a.id || !b.id) return;
  const first = await db.from("bundles").update({ sort_order: b.sortOrder }).eq("id", a.id).select("id");
  if (first.error || !first.data?.length) fail(first.error, "Gagal menyusun semula.");
  const second = await db.from("bundles").update({ sort_order: a.sortOrder }).eq("id", b.id).select("id");
  if (second.error || !second.data?.length) fail(second.error, "Gagal menyusun semula.");
}

// ───────── Helai baju (jadual `pieces`) ─────────

export async function listPieces(db: AdminDb): Promise<Piece[]> {
  const { data, error } = await db.from("pieces").select(PIECE_COLUMNS).order("sort_order", { ascending: true });
  if (error) fail(error, "Gagal memuatkan helai baju.");
  return ((data ?? []) as unknown as PieceRow[]).map(rowToPiece);
}

function pieceRow(p: Piece) {
  return {
    name: p.name.trim(),
    brand: p.brand.trim(),
    size: p.size.trim(),
    pit: p.pit,
    length: p.length,
    condition: p.condition.trim(),
    note: p.note.trim(),
    price: Math.round(p.price),
    image: p.image ?? null,
    sold: p.sold,
    hidden: p.hidden,
    sort_order: p.sortOrder,
  };
}

export async function savePiece(db: AdminDb, p: Piece, all: Piece[]): Promise<void> {
  const problem = validatePiece(p);
  if (problem) throw new Error(problem);
  if (p.id) {
    const { data, error } = await db.from("pieces").update(pieceRow(p)).eq("id", p.id).select("id");
    if (error) fail(error, "Gagal menyimpan helai.");
    if (!data?.length) throw new Error("Tiada kebenaran untuk mengubah helai ini. Log masuk semula.");
    return;
  }
  // Helai baru di atas sekali.
  const sortOrder = all.reduce((m, x) => Math.min(m, x.sortOrder), 0) - 10;
  const { error } = await db.from("pieces").insert(pieceRow({ ...p, sortOrder }));
  if (error) fail(error, "Gagal menambah helai.");
}

export async function deletePiece(db: AdminDb, p: Piece): Promise<void> {
  if (!p.id) return;
  const { data, error } = await db.from("pieces").delete().eq("id", p.id).select("id");
  if (error) fail(error, "Gagal memadam helai.");
  if (!data?.length) throw new Error("Tiada kebenaran untuk memadam helai ini.");
  if (p.image) await deleteImages(db, [p.image]);
}

export async function setPieceFlags(db: AdminDb, p: Piece, flags: Partial<Pick<Piece, "sold" | "hidden">>): Promise<void> {
  if (!p.id) return;
  const { data, error } = await db.from("pieces").update(flags).eq("id", p.id).select("id");
  if (error) fail(error, "Gagal menyimpan.");
  if (!data?.length) throw new Error("Tiada kebenaran untuk mengubah helai ini.");
}

export async function swapPieceOrder(db: AdminDb, a: Piece, b: Piece): Promise<void> {
  if (!a.id || !b.id) return;
  // Kalau sama (contoh helai lama semua 0), jarakkan dulu supaya pertukaran bermakna.
  const [sa, sb] = a.sortOrder === b.sortOrder ? [a.sortOrder, a.sortOrder + 1] : [a.sortOrder, b.sortOrder];
  const first = await db.from("pieces").update({ sort_order: sb }).eq("id", a.id).select("id");
  if (first.error || !first.data?.length) fail(first.error, "Gagal menyusun semula.");
  const second = await db.from("pieces").update({ sort_order: sa }).eq("id", b.id).select("id");
  if (second.error || !second.data?.length) fail(second.error, "Gagal menyusun semula.");
}
