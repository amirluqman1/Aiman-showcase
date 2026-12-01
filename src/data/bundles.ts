// Model data bundle + data awal (snapshot).
//
// Data sebenar diurus dari halaman /admin/ dan disimpan dalam pangkalan data Neon.
// `snapshotBundles` di bawah ialah salinan awal: dipaparkan serta-merta semasa laman dibuka,
// dan dipakai kalau pangkalan data tak dapat dicapai. Ia BUKAN tempat untuk mengedit produk.

export type Tier = "standard" | "premium";

export type BundleItem = {
  name: string;
  qty: number;
  /** ID gambar item dalam pangkalan data (jadual bundle_images). */
  image?: string | null;
};

export type World = { inner: string; mid: string; outer: string; accent: string };

export type Bundle = {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tier: Tier;
  price: number; // RM, harga bundle
  compareAt: number; // RM, harga kalau beli satu-satu
  badge?: string | null;
  theme: string; // kunci dalam THEMES
  perks: string[];
  items: BundleItem[];
  /** ID gambar utama dalam pangkalan data. */
  mainImage?: string | null;
  hidden?: boolean;
  sortOrder: number;
  /** Gambar yang sudah diselesaikan (data URL). Diisi oleh penyimpan data pada masa jalan, bukan disimpan. */
  photos?: { main?: string; items?: (string | undefined)[] };
};

// ───────── Tema warna (dipilih dari admin) ─────────
export const THEMES = {
  noir: { label: "Hitam dan emas", inner: "#8a6420", mid: "#2b1e0e", outer: "#0a0706", accent: "#f0c568" },
  zamrud: { label: "Hijau zamrud", inner: "#1f8f64", mid: "#0b3b2c", outer: "#031210", accent: "#f0cf7d" },
  pasir: { label: "Pasir dan krim", inner: "#b3925a", mid: "#4a3b24", outer: "#120e08", accent: "#f1e3c3" },
  kelabu: { label: "Kelabu biru", inner: "#5b6b82", mid: "#232a36", outer: "#0a0c10", accent: "#c7d4e4" },
  coklat: { label: "Coklat hangat", inner: "#a9683a", mid: "#4a2a17", outer: "#130a05", accent: "#f2c9a0" },
  laut: { label: "Biru laut", inner: "#2f5f9e", mid: "#12294a", outer: "#060d18", accent: "#b9d4f5" },
  burgundi: { label: "Merah burgundi", inner: "#9a2f46", mid: "#3d0f1b", outer: "#12040a", accent: "#f0b8c4" },
} as const satisfies Record<string, World & { label: string }>;

export type ThemeKey = keyof typeof THEMES;

export const themeKeys = Object.keys(THEMES) as ThemeKey[];

export function heroWorld(b: Pick<Bundle, "theme">): World {
  return THEMES[b.theme as ThemeKey] ?? THEMES.noir;
}

/** Tiga warna untuk visual placeholder: latar, jubin, siluet. */
export function themePalette(b: Pick<Bundle, "theme">): [string, string, string] {
  const w = heroWorld(b);
  return [w.mid, w.inner, w.accent];
}

/** Dua baris tajuk: perkataan pertama, baki. */
export function heroTitle(b: Pick<Bundle, "name">): [string, string] {
  const [first, ...rest] = b.name.trim().split(/\s+/);
  return [first ?? "", rest.join(" ") || first || ""];
}

export function totalPieces(bundle: Pick<Bundle, "items">): number {
  return bundle.items.reduce((sum, i) => sum + i.qty, 0);
}

export function savingPercent(bundle: Pick<Bundle, "price" | "compareAt">): number {
  if (!bundle.compareAt) return 0;
  return Math.round(((bundle.compareAt - bundle.price) / bundle.compareAt) * 100);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function emptyBundle(tier: Tier = "standard"): Bundle {
  return {
    slug: "",
    name: "",
    tagline: "",
    description: "",
    tier,
    price: 0,
    compareAt: 0,
    badge: null,
    theme: tier === "premium" ? "noir" : "kelabu",
    perks: [],
    items: [{ name: "", qty: 1, image: null }],
    mainImage: null,
    hidden: false,
    sortOrder: 0,
  };
}

/** Salinan bundle untuk disunting: pastikan medan yang mungkin kosong ada nilai lalai. */
export function withDefaultsFor(b: Bundle): Bundle {
  return {
    ...b,
    badge: b.badge ?? "",
    perks: [...b.perks],
    items: b.items.length ? b.items.map((i) => ({ ...i })) : [{ name: "", qty: 1, image: null }],
  };
}

// ───────── Data awal (snapshot) ─────────
const item = (name: string, qty: number): BundleItem => ({ name, qty, image: null });

export const snapshotBundles: Bundle[] = [
  {
    slug: "noir-signature",
    name: "Noir Signature Set",
    tagline: "Serba hitam. Potongan kemas, fabrik tebal.",
    description:
      "Set lengkap untuk majlis, mesyuarat penting atau dinner. Semua piece sedondon, jadi tak payah pening nak padan.",
    tier: "premium",
    price: 599,
    compareAt: 890,
    badge: "Terhad",
    theme: "noir",
    perks: ["Fabrik premium, tak mudah berkedut", "Dibungkus dalam gift box", "Kad ucapan percuma"],
    items: [
      item("Blazer unstructured", 1),
      item("Kemeja cotton premium", 2),
      item("Seluar slack tailored", 2),
      item("Tali pinggang kulit", 1),
    ],
    sortOrder: 10,
  },
  {
    slug: "raya-heirloom",
    name: "Raya Heirloom Set",
    tagline: "Sedondon sekeluarga, kemas dari kepala ke kaki.",
    description:
      "Koleksi tradisional dengan sentuhan moden. Warna dipilih supaya cantik depan kamera dan selesa dipakai seharian.",
    tier: "premium",
    price: 449,
    compareAt: 650,
    badge: "Edisi Raya",
    theme: "zamrud",
    perks: ["Fabrik jatuh dan sejuk", "Gift box eksklusif", "Warna sedondon keluarga"],
    items: [
      item("Baju Melayu cekak musang", 1),
      item("Kain samping songket", 1),
      item("Songkok", 1),
      item("Butang set", 1),
    ],
    sortOrder: 20,
  },
  {
    slug: "linen-executive",
    name: "Linen Executive",
    tagline: "Ringan, sejuk, tetap nampak profesional.",
    description: "Pilihan sesuai untuk cuaca panas. Potongan slim-regular yang kemas tanpa rasa ketat.",
    tier: "premium",
    price: 479,
    compareAt: 720,
    badge: null,
    theme: "pasir",
    perks: ["Linen campuran, selesa bernafas", "Mudah dijaga", "Pelbagai warna neutral"],
    items: [item("Kemeja linen lengan panjang", 3), item("Seluar linen", 2), item("Kemeja polo premium", 1)],
    sortOrder: 30,
  },
  {
    slug: "daily-basic",
    name: "Daily Basic",
    tagline: "Asas wardrobe untuk setiap hari.",
    description: "Bundle paling jimat untuk mula. Warna basic yang senang dipadankan antara satu sama lain.",
    tier: "standard",
    price: 129,
    compareAt: 189,
    badge: "Paling laris",
    theme: "kelabu",
    perks: ["Cotton lembut", "Warna senang padan"],
    items: [item("T-shirt cotton", 3), item("Seluar jogger", 1)],
    sortOrder: 40,
  },
  {
    slug: "weekend-casual",
    name: "Weekend Casual",
    tagline: "Lepak, jalan-jalan, hangout. Semua siap.",
    description: "Santai tapi tetap kemas. Sesuai untuk hujung minggu dan percutian.",
    tier: "standard",
    price: 199,
    compareAt: 290,
    badge: null,
    theme: "coklat",
    perks: ["Fabrik ringan", "Potongan selesa"],
    items: [item("Polo shirt", 2), item("T-shirt oversize", 2), item("Seluar pendek", 1)],
    sortOrder: 50,
  },
  {
    slug: "kerja-smart",
    name: "Kerja Smart",
    tagline: "Dari pejabat terus ke makan malam.",
    description: "Set pakaian kerja yang tak payah gosok lama. Kemas, selesa, dan tahan basuh.",
    tier: "standard",
    price: 249,
    compareAt: 360,
    badge: null,
    theme: "laut",
    perks: ["Anti-kedut", "Warna korporat"],
    items: [item("Kemeja kerja", 3), item("Seluar slack", 2)],
    sortOrder: 60,
  },
];

export function getBundle(bundles: Bundle[], slug: string | null | undefined): Bundle | undefined {
  return slug ? bundles.find((b) => b.slug === slug) : undefined;
}
