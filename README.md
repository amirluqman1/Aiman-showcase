# AIMAN: website jual bundle baju + Premium Showcase

Next.js + Tailwind. Order dibuat melalui WhatsApp. Dihos di GitHub Pages (export statik).

## Jalankan di komputer sendiri

```bash
npm install
npm run dev        # buka http://localhost:3000
```

## Tukar kandungan

| Nak tukar | Edit fail |
|---|---|
| Bundle, harga, item, warna | `src/data/bundles.ts` |
| Nama brand, tagline, nombor WhatsApp | `src/lib/site.ts` |
| Gambar produk | letak dalam `public/bundles/`, lepas tu isi `image` dalam `bundles.ts` |

Semua data dalam `bundles.ts` sekarang ialah **contoh**. Ganti dengan produk sebenar.

Nombor WhatsApp: format kod negara + nombor tanpa `+` (contoh `601127301938`).
Boleh override guna environment variable `NEXT_PUBLIC_WHATSAPP_NUMBER`.

## Deploy ke GitHub Pages

Workflow `.github/workflows/deploy.yml` build dan deploy automatik bila ada push ke `main`.

Setup sekali sahaja: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Alamat website: `https://<username>.github.io/<nama-repo>/`

Untuk test export macam di Pages secara lokal:

```bash
BASE_PATH=/Aiman-showcase npm run build   # hasil dalam folder out/
```

Nota: sebab Pages hos fail statik sahaja, `output: "export"` dihidupkan dalam `next.config.ts`
dan fitur yang perlukan server (cth. `cacheComponents`) tak boleh digunakan.
