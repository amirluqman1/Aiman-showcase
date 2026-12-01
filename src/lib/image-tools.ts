// Pemprosesan gambar dalam pelayar sebelum disimpan ke pangkalan data:
// kecilkan, buang latar putih/cerah (kalau gambar berlatar putih), dan mampat ke WebP.
// Semuanya berlaku dalam telefon/komputer pengguna; tiada gambar dihantar ke pihak ketiga.

/** Had saiz teks data URL dalam pangkalan data (mesti sepadan dengan check constraint). */
export const MAX_DATA_CHARS = 850_000;

export type ProcessedImage = {
  dataUrl: string;
  width: number;
  height: number;
  /** Latar putih telah dibuang. */
  removedBackground: boolean;
  bytes: number;
};

async function loadBitmap(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(file);
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error("Gagal membaca gambar"));
    r.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Buang latar cerah yang bersambung dengan tepi gambar (flood-fill dari tepi).
 * Hanya jalan kalau kebanyakan tepi memang putih/cerah dan legap. Pulangkan true kalau latar dibuang.
 */
export function removeLightBackground(ctx: CanvasRenderingContext2D, w: number, h: number, tol = 28): boolean {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const lo = 255 - tol;
  const isLight = (p: number) => d[p + 3] > 200 && d[p] >= lo && d[p + 1] >= lo && d[p + 2] >= lo;

  // Semak tepi: kalau sudah lutsinar, atau bukan putih, jangan sentuh.
  let light = 0;
  let clear = 0;
  let total = 0;
  const probe = (x: number, y: number) => {
    const p = (y * w + x) * 4;
    total++;
    if (d[p + 3] < 20) clear++;
    else if (isLight(p)) light++;
  };
  for (let x = 0; x < w; x++) {
    probe(x, 0);
    probe(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    probe(0, y);
    probe(w - 1, y);
  }
  if (clear / total > 0.6 || light / total < 0.6) return false;

  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (x: number, y: number) => {
    const i = y * w + x;
    if (seen[i]) return;
    if (!isLight(i * 4)) return;
    seen[i] = 1;
    queue[tail++] = i;
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let i = 0; i < seen.length; i++) if (seen[i]) d[i * 4 + 3] = 0;

  // Bersihkan "halo" putih di tepi objek: piksel cerah yang bersebelahan latar yang dibuang.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (seen[i]) continue;
      const near =
        (x > 0 && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (y > 0 && seen[i - w]) || (y < h - 1 && seen[i + w]);
      if (!near) continue;
      const p = i * 4;
      const m = Math.min(d[p], d[p + 1], d[p + 2]);
      if (m >= 225) d[p + 3] = 0;
      else if (m >= 195) d[p + 3] = Math.min(d[p + 3], 120);
    }
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

/**
 * Kecilkan, buang latar (pilihan) dan mampat ke WebP. Kalau hasil terlalu besar, kecilkan lagi sehingga muat.
 * Safari lama tak boleh enkod WebP, jadi PNG dipakai sebagai ganti (dikecilkan lagi kalau perlu).
 */
export async function processImage(
  file: Blob,
  opts: { maxSide: number; removeBackground: boolean },
): Promise<ProcessedImage> {
  const bmp = await loadBitmap(file);
  let side = opts.maxSide;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Pelayar tak menyokong pemprosesan gambar.");
    ctx.drawImage(bmp, 0, 0, w, h);
    const removed = opts.removeBackground ? removeLightBackground(ctx, w, h) : false;

    const blob = (await canvasToBlob(canvas, "image/webp", 0.82)) ?? (await canvasToBlob(canvas, "image/png", 1));
    if (blob) {
      const dataUrl = await blobToDataUrl(blob);
      if (dataUrl.length <= MAX_DATA_CHARS) {
        bmp.close?.();
        return { dataUrl, width: w, height: h, removedBackground: removed, bytes: blob.size };
      }
    }
    side = Math.round(side * 0.78);
  }
  bmp.close?.();
  throw new Error("Gambar terlalu besar untuk disimpan. Cuba gambar yang lebih kecil.");
}
