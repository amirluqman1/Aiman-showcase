// CONTOH DATA. Ganti dengan produk sebenar kau.
// Nak letak gambar sebenar: simpan dalam /public/bundles/ lepas tu isi `image: "/bundles/nama.jpg"`.
// Kalau `image` kosong, website guna visual gradient sebagai placeholder.

export type Tier = "standard" | "premium";

export type BundleItem = {
  name: string;
  qty: number;
};

export type Bundle = {
  slug: string;
  name: string;
  tagline: string;
  tier: Tier;
  price: number; // harga bundle (RM)
  compareAt: number; // harga kalau beli satu-satu (RM)
  items: BundleItem[];
  description: string;
  perks: string[];
  palette: [string, string, string]; // 3 warna untuk visual placeholder
  badge?: string;
  image?: string;
};

export const bundles: Bundle[] = [
  // ───────── PREMIUM SHOWCASE ─────────
  {
    slug: "noir-signature",
    name: "Noir Signature Set",
    tagline: "Serba hitam. Potongan kemas, fabrik tebal.",
    tier: "premium",
    price: 599,
    compareAt: 890,
    badge: "Terhad",
    items: [
      { name: "Blazer unstructured", qty: 1 },
      { name: "Kemeja cotton premium", qty: 2 },
      { name: "Seluar slack tailored", qty: 2 },
      { name: "Tali pinggang kulit", qty: 1 },
    ],
    description:
      "Set lengkap untuk majlis, mesyuarat penting atau dinner. Semua piece sedondon, jadi tak payah pening nak padan.",
    perks: [
      "Fabrik premium, tak mudah berkedut",
      "Dibungkus dalam gift box",
      "Kad ucapan percuma",
    ],
    palette: ["#1b1b1d", "#3a3a3f", "#c8a45a"],
  },
  {
    slug: "raya-heirloom",
    name: "Raya Heirloom Set",
    tagline: "Sedondon sekeluarga, kemas dari kepala ke kaki.",
    tier: "premium",
    price: 449,
    compareAt: 650,
    badge: "Edisi Raya",
    items: [
      { name: "Baju Melayu cekak musang", qty: 1 },
      { name: "Kain samping songket", qty: 1 },
      { name: "Songkok", qty: 1 },
      { name: "Butang set", qty: 1 },
    ],
    description:
      "Koleksi tradisional dengan sentuhan moden. Warna dipilih supaya cantik depan kamera dan selesa dipakai seharian.",
    perks: ["Fabrik jatuh dan sejuk", "Gift box eksklusif", "Warna sedondon keluarga"],
    palette: ["#143a2f", "#1f6b52", "#d9b86a"],
  },
  {
    slug: "linen-executive",
    name: "Linen Executive",
    tagline: "Ringan, sejuk, tetap nampak profesional.",
    tier: "premium",
    price: 479,
    compareAt: 720,
    items: [
      { name: "Kemeja linen lengan panjang", qty: 3 },
      { name: "Seluar linen", qty: 2 },
      { name: "Kemeja polo premium", qty: 1 },
    ],
    description:
      "Pilihan sesuai untuk cuaca panas. Potongan slim-regular yang kemas tanpa rasa ketat.",
    perks: ["Linen campuran, selesa bernafas", "Mudah dijaga", "Pelbagai warna neutral"],
    palette: ["#2b2a26", "#8a7f69", "#e8dcc2"],
  },

  // ───────── STANDARD ─────────
  {
    slug: "daily-basic",
    name: "Daily Basic",
    tagline: "Asas wardrobe untuk setiap hari.",
    tier: "standard",
    price: 129,
    compareAt: 189,
    badge: "Paling laris",
    items: [
      { name: "T-shirt cotton", qty: 3 },
      { name: "Seluar jogger", qty: 1 },
    ],
    description:
      "Bundle paling jimat untuk mula. Warna basic yang senang dipadankan antara satu sama lain.",
    perks: ["Cotton lembut", "Warna senang padan"],
    palette: ["#23272f", "#3d4655", "#9fb0c8"],
  },
  {
    slug: "weekend-casual",
    name: "Weekend Casual",
    tagline: "Lepak, jalan-jalan, hangout. Semua siap.",
    tier: "standard",
    price: 199,
    compareAt: 290,
    items: [
      { name: "Polo shirt", qty: 2 },
      { name: "T-shirt oversize", qty: 2 },
      { name: "Seluar pendek", qty: 1 },
    ],
    description: "Santai tapi tetap kemas. Sesuai untuk hujung minggu dan percutian.",
    perks: ["Fabrik ringan", "Potongan selesa"],
    palette: ["#2a2320", "#6b4f3f", "#e0b48f"],
  },
  {
    slug: "kerja-smart",
    name: "Kerja Smart",
    tagline: "Dari pejabat terus ke makan malam.",
    tier: "standard",
    price: 249,
    compareAt: 360,
    items: [
      { name: "Kemeja kerja", qty: 3 },
      { name: "Seluar slack", qty: 2 },
    ],
    description: "Set pakaian kerja yang tak payah gosok lama. Kemas, selesa, dan tahan basuh.",
    perks: ["Anti-kedut", "Warna korporat"],
    palette: ["#1d2530", "#34506e", "#c7d4e4"],
  },
];

export const premiumBundles = bundles.filter((b) => b.tier === "premium");
export const standardBundles = bundles.filter((b) => b.tier === "standard");

export function getBundle(slug: string): Bundle | undefined {
  return bundles.find((b) => b.slug === slug);
}

export function totalPieces(bundle: Bundle): number {
  return bundle.items.reduce((sum, i) => sum + i.qty, 0);
}

export function savingPercent(bundle: Bundle): number {
  return Math.round(((bundle.compareAt - bundle.price) / bundle.compareAt) * 100);
}
