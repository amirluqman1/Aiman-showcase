// Tetapan utama website. Tukar di sini sahaja, semua page ikut berubah.

export const site = {
  name: "AIMAN",
  tagline: "Bundle baju pilihan, siap padan.",
  description:
    "Beli baju secara bundle: jimat, siap padan, dan ada koleksi Premium Showcase untuk yang nak tampil lebih berkelas.",
  // Format: kod negara + nombor, tanpa + atau ruang. Contoh Malaysia: 60123456789
  // Boleh override guna environment variable NEXT_PUBLIC_WHATSAPP_NUMBER
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "60123456789",
};

export function formatRM(amount: number): string {
  return `RM${amount.toLocaleString("en-MY")}`;
}

export function whatsappLink(message: string): string {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
