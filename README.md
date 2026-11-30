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
| Gambar produk (hero) | lihat bahagian "Gambar bundle" di bawah |
| Warna hero setiap bundle | `world` dalam `bundles.ts` (`inner` cahaya tengah, `mid`, `outer` tepi, `accent` emas) |
| Tajuk hero (2 baris) | `heroTitle` dalam `bundles.ts` (baris 1 outline, baris 2 tebal) |

Semua data dalam `bundles.ts` sekarang ialah **contoh**. Ganti dengan produk sebenar.

Nombor WhatsApp: format kod negara + nombor tanpa `+` (contoh `601127301938`).
Boleh override guna environment variable `NEXT_PUBLIC_WHATSAPP_NUMBER`.

## Komponen hero

Hero home ialah `src/components/ui/bundle-product-hero.tsx` (diadaptasi daripada komponen "Sneaker Product Hero",
dianimasi dengan [GSAP](https://gsap.com), lesen "Standard no charge"). Folder `components/ui` ialah konvensyen shadcn:
`components.json` di root memberitahu `npx shadcn add ...` supaya letak komponen di situ.
`src/components/ShowcaseHero.tsx` menyambungkan data bundle premium ke komponen itu dan buka WhatsApp bila butang order ditekan.

Rating dan review sengaja kosong. Isi `rating` dan `reviews` pada komponen hanya bila ada review sebenar.

## Gambar bundle (hero)

Selagi tiada gambar, hero guna siluet pakaian sebagai placeholder. Bila gambar siap:

1. **Latar putih mesti dibuang dulu** (format WebP atau PNG lutsinar). Gambar berlatar putih akan nampak berkotak atas latar gelap.
2. Letak dalam `public/img/bundles/<slug>/`, contoh `public/img/bundles/noir-signature/`.
   - `main.webp`: gambar utama flat-lay bundle (muncul di tengah)
   - `item-1.webp`, `item-2.webp`, ...: satu gambar setiap item, ikut susunan `items` (jadi bahan terapung berparallax)
3. Isi dalam `bundles.ts`:

```ts
photos: {
  main: "/img/bundles/noir-signature/main.webp",
  items: ["/img/bundles/noir-signature/item-1.webp", "/img/bundles/noir-signature/item-2.webp"],
},
```

Laluan bermula dengan `/img/...` sahaja. Prefix `/Aiman-showcase` ditambah automatik (diuji).
Saiz cadangan: sisi panjang 1600px, kurang 300 KB setiap satu.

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
