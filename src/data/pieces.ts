// Helai baju preloved: satu rekod = satu helai, biasanya satu stok sahaja.
// Data sebenar diurus dari /admin/ (tab "Helai baju") dan disimpan dalam jadual `pieces` di Neon.

export type Piece = {
  id?: string;
  /** Contoh: "Jaket denim trucker". */
  name: string;
  brand: string;
  /** Saiz pada tag, contoh "L" atau "32". */
  size: string;
  /** Pit to pit, inci. */
  pit: number | null;
  /** Panjang baju/seluar, inci. */
  length: number | null;
  /** Contoh: "9/10", "Ada kesan kotor kecil". */
  condition: string;
  note: string;
  price: number;
  /** ID gambar dalam jadual bundle_images. */
  image?: string | null;
  sold: boolean;
  hidden: boolean;
  sortOrder: number;
  /** Gambar yang sudah dimuat (data URL). Diisi pada masa jalan. */
  photo?: string;
};

export type PieceRow = {
  id: string;
  name: string;
  brand: string;
  size: string;
  pit: number | string | null;
  length: number | string | null;
  condition: string;
  note: string;
  price: number;
  image: string | null;
  sold: boolean;
  hidden: boolean;
  sort_order: number;
};

export const PIECE_COLUMNS = "id,name,brand,size,pit,length,condition,note,price,image,sold,hidden,sort_order";

const num = (v: number | string | null) => (v === null || v === "" ? null : Number(v));

export function rowToPiece(r: PieceRow): Piece {
  return {
    id: r.id,
    name: r.name,
    brand: r.brand,
    size: r.size,
    pit: num(r.pit),
    length: num(r.length),
    condition: r.condition,
    note: r.note,
    price: r.price,
    image: r.image,
    sold: r.sold,
    hidden: r.hidden,
    sortOrder: r.sort_order,
  };
}

export function emptyPiece(): Piece {
  return { name: "", brand: "", size: "", pit: null, length: null, condition: "", note: "", price: 0, image: null, sold: false, hidden: false, sortOrder: 0 };
}

/** Ukuran dalam satu baris, contoh "P2P 22″ · Panjang 29″". */
export function measureText(p: Pick<Piece, "pit" | "length">): string {
  return [p.pit ? `P2P ${p.pit}″` : "", p.length ? `Panjang ${p.length}″` : ""].filter(Boolean).join(" · ");
}

export function validatePiece(p: Piece): string | null {
  if (!p.name.trim()) return "Isi nama baju.";
  if (p.name.trim().length > 80) return "Nama terlalu panjang (maksimum 80 aksara).";
  if (p.brand.length > 40) return "Jenama terlalu panjang (maksimum 40 aksara).";
  if (p.size.length > 20) return "Saiz terlalu panjang (maksimum 20 aksara).";
  if (p.condition.length > 40) return "Keadaan terlalu panjang (maksimum 40 aksara).";
  if (p.note.length > 300) return "Nota terlalu panjang (maksimum 300 aksara).";
  if (!Number.isFinite(p.price) || p.price < 0) return "Harga mesti nombor dan tak boleh negatif.";
  for (const [label, v] of [["Pit to pit", p.pit], ["Panjang", p.length]] as const) {
    if (v !== null && (!Number.isFinite(v) || v <= 0 || v >= 100)) return `${label} mesti nombor antara 1 dan 99 inci.`;
  }
  return null;
}
