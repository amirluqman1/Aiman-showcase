"use client";

// Data bundle untuk laman awam: baca-sahaja daripada Neon, tanpa SDK supaya laman kekal ringan.
// Aliran: token awam Neon Auth, lalu Data API (PostgREST). Row-level security menjadikannya baca-sahaja.
// Keutamaan: Neon (hidup), lalu salinan terakhir dalam pelayar, lalu snapshot yang dibina bersama laman.
// Gambar (data URL WebP) dimuat berasingan selepas senarai siap, supaya senarai kekal kecil dan cepat.

import { useEffect, useSyncExternalStore } from "react";
import { backend } from "@/lib/backend";
import { snapshotBundles, type Bundle, type BundleItem } from "@/data/bundles";
import { PIECE_COLUMNS, rowToPiece, type Piece, type PieceRow } from "@/data/pieces";

export type BundleRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tier: "standard" | "premium";
  price: number;
  compare_at: number;
  badge: string | null;
  theme: string;
  perks: string[] | null;
  items: BundleItem[] | null;
  main_image: string | null;
  hidden: boolean;
  sort_order: number;
};

export const BUNDLE_COLUMNS =
  "id,slug,name,tagline,description,tier,price,compare_at,badge,theme,perks,items,main_image,hidden,sort_order";

export function rowToBundle(r: BundleRow): Bundle {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    description: r.description,
    tier: r.tier,
    price: r.price,
    compareAt: r.compare_at,
    badge: r.badge,
    theme: r.theme,
    perks: r.perks ?? [],
    items: (r.items ?? []).map((i) => ({ name: i.name, qty: i.qty, image: i.image ?? null })),
    mainImage: r.main_image,
    hidden: r.hidden,
    sortOrder: r.sort_order,
  };
}

/** Semua ID gambar yang dirujuk oleh senarai bundle. */
export function imageIds(bundles: Bundle[]): string[] {
  const ids = new Set<string>();
  for (const b of bundles) {
    if (b.mainImage) ids.add(b.mainImage);
    for (const i of b.items) if (i.image) ids.add(i.image);
  }
  return [...ids];
}

/** Letak gambar yang sudah dimuat ke dalam bundle (`photos`). */
export function withPhotos(b: Bundle, images: ReadonlyMap<string, string>): Bundle {
  const main = b.mainImage ? images.get(b.mainImage) : undefined;
  const items = b.items.map((i) => (i.image ? images.get(i.image) : undefined));
  if (!main && items.every((x) => !x)) return b;
  return { ...b, photos: { main, items } };
}

const CACHE_KEY = "aiman-bundles-v1";
const IMG_PREFIX = "aiman-img-v1:";

export async function getJSON<T>(url: string, opts: RequestInit, ms: number): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export async function anonymousHeaders(timeout = 7000): Promise<HeadersInit> {
  const { token } = await getJSON<{ token: string }>(`${backend.authUrl}/token/anonymous`, {}, timeout);
  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

// ───────── Keadaan (store luaran untuk useSyncExternalStore) ─────────
type Source = "snapshot" | "cache" | "live";
type State = { bundles: Bundle[]; pieces: Piece[]; source: Source; loaded: boolean };

const initial: State = { bundles: snapshotBundles, pieces: [], source: "snapshot", loaded: false };
let state: State = initial;
let raw: Bundle[] = snapshotBundles;
let rawPieces: Piece[] = [];
const images = new Map<string, string>();
const listeners = new Set<() => void>();
let started = false;

function emit(patch: Partial<Pick<State, "source" | "loaded">> = {}) {
  state = {
    ...state,
    ...patch,
    bundles: raw.map((b) => withPhotos(b, images)),
    pieces: rawPieces.map((p) => (p.image && images.has(p.image) ? { ...p, photo: images.get(p.image) } : p)),
  };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function readCachedImage(id: string): string | undefined {
  try {
    return localStorage.getItem(IMG_PREFIX + id) ?? undefined;
  } catch {
    return undefined;
  }
}

function saveCachedImage(id: string, data: string) {
  try {
    localStorage.setItem(IMG_PREFIX + id, data);
  } catch {
    /* penuh atau mod peribadi: tak apa, gambar dimuat semula lain kali */
  }
}

function pruneCachedImages(keep: Set<string>) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(IMG_PREFIX) && !keep.has(k.slice(IMG_PREFIX.length))) localStorage.removeItem(k);
    }
  } catch {
    /* abaikan */
  }
}

async function loadImages(ids: string[], headers: HeadersInit | null) {
  const need = ids.filter((id) => !images.has(id));
  for (const id of need) {
    const c = readCachedImage(id);
    if (c) images.set(id, c);
  }
  if (need.some((id) => images.has(id))) emit();
  if (!headers) return;
  const missing = need.filter((id) => !images.has(id));
  for (let i = 0; i < missing.length; i += 3) {
    const batch = missing.slice(i, i + 3);
    try {
      const rows = await getJSON<{ id: string; data: string }[]>(
        `${backend.dataApiUrl}/bundle_images?id=in.(${batch.join(",")})&select=id,data`,
        { headers },
        15000,
      );
      for (const r of rows) {
        images.set(r.id, r.data);
        saveCachedImage(r.id, r.data);
      }
      emit();
    } catch (err) {
      console.warn("[bundles] gagal muat gambar:", err);
    }
  }
}

function allImageIds(): string[] {
  return [...imageIds(raw), ...rawPieces.map((p) => p.image).filter((x): x is string => !!x)];
}

async function load() {
  // 1) Salinan terakhir dalam pelayar: paparan segera sementara menunggu Neon.
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null") as { bundles?: Bundle[]; pieces?: Piece[] } | null;
    if (cached?.bundles?.length) {
      raw = cached.bundles;
      rawPieces = cached.pieces ?? [];
      await loadImages(allImageIds(), null);
      emit({ source: "cache" });
    }
  } catch {
    /* abaikan */
  }

  // 2) Hidup daripada Neon.
  try {
    const headers = await anonymousHeaders();
    const rows = await getJSON<BundleRow[]>(
      `${backend.dataApiUrl}/bundles?select=${BUNDLE_COLUMNS}&hidden=eq.false&order=sort_order.asc`,
      { headers },
      7000,
    );
    raw = rows.map(rowToBundle);
    // Helai baju: berasingan supaya masalah pada jadual ini tak menjejaskan senarai bundle.
    try {
      const pieceRows = await getJSON<PieceRow[]>(
        `${backend.dataApiUrl}/pieces?select=${PIECE_COLUMNS}&hidden=eq.false&order=sold.asc,sort_order.asc`,
        { headers },
        7000,
      );
      rawPieces = pieceRows.map(rowToPiece);
    } catch (err) {
      console.warn("[pieces] gagal muat helai baju:", err instanceof Error ? err.message : err);
    }
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), bundles: raw, pieces: rawPieces }));
    } catch {
      /* abaikan */
    }
    const ids = allImageIds();
    pruneCachedImages(new Set(ids));
    emit({ source: "live", loaded: true });
    await loadImages(ids, headers);
  } catch (err) {
    console.warn("[bundles] Neon tak dapat dicapai, guna salinan:", err instanceof Error ? err.message : err);
    emit({ loaded: true });
  }
}

export function ensureLoaded() {
  if (started) return;
  started = true;
  void load();
}

/** Senarai bundle untuk laman awam. Mula dengan snapshot, lalu dikemas kini bila data hidup tiba. */
export function useBundles() {
  useEffect(() => {
    ensureLoaded();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}
