// Tetapan utama website. Tukar di sini sahaja, semua page ikut berubah.

export const site = {
  name: "AIMAN",
  tagline: "Bundle baju pilihan, siap padan.",
  description:
    "Beli baju secara bundle: jimat, siap padan, dan ada koleksi Premium Showcase untuk yang nak tampil lebih berkelas.",
  // Format: kod negara + nombor, tanpa + atau ruang. Contoh Malaysia: 601127301938 (dari 011-27301938)
  // Boleh override guna environment variable NEXT_PUBLIC_WHATSAPP_NUMBER
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "601127301938",
};

// Laluan aset dalam /public. Perlu prefix basePath bila dihos di GitHub Pages (/Aiman-showcase).
export function asset(path: string): string {
  // Gambar dari pangkalan data (data URL) dan URL penuh tak perlu prefix.
  if (/^(data:|https?:|blob:)/.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}

/** Pautan ke halaman butiran bundle. Satu halaman statik yang baca slug daripada URL. */
export function bundleHref(slug: string): string {
  return `/bundle/?s=${encodeURIComponent(slug)}`;
}

export function formatRM(amount: number): string {
  return `RM${amount.toLocaleString("en-MY")}`;
}

export function whatsappLink(message: string): string {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
