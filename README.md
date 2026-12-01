# AIMAN: website jual bundle baju + Premium Showcase

Next.js + Tailwind. Order dibuat melalui WhatsApp. Dihos di GitHub Pages (export statik).

## Jalankan di komputer sendiri

```bash
npm install
npm run dev        # buka http://localhost:3000
```

## Urus bundle dari admin (tak perlu edit GitHub)

Buka **https://amirluqman1.github.io/Aiman-showcase/admin/** (boleh bookmark di telefon).

Dari situ kau boleh:
- tukar nama, harga, harga coret, tagline, penerangan, label, tema warna dan senarai item,
- **upload gambar** (dimampatkan ke WebP dan latar putih dibuang secara automatik),
- tambah, padam, sorok/papar dan susun bundle.

Perubahan nampak di laman **serta-merta** (tanpa build). Data disimpan dalam pangkalan data Neon projek `aiman-showcase`
(skema dalam `db/schema.sql`). Hanya akaun admin yang boleh menulis; ia dikuatkuasakan oleh pangkalan data (row-level security).

### Kali pertama: daftar akaun pemilik
1. Buka halaman admin, tekan **Daftar akaun pemilik (kali pertama)**, guna emel `bodobodoahh@gmail.com`.
2. Masukkan kod 6 digit yang dihantar ke emel, dan kau terus masuk.
3. Selepas berjaya daftar, **tutup pendaftaran** (Neon Auth: `disable_sign_up = true`) supaya tiada orang lain boleh daftar.

Lupa kata laluan: tekan **Lupa kata laluan** di skrin log masuk (kod dihantar ke emel).

### Nota
- Butiran bundle ialah satu halaman: `/bundle/?s=<slug>`. Bundle baru terus ada halaman tanpa build.
- Data awal (snapshot) dalam `src/data/bundles.ts` hanya dipakai bila pangkalan data tak dapat dicapai. Jangan edit produk di situ.
- Gambar disimpan dalam pangkalan data (bukan storan objek) sebab laman statik tak boleh menyimpan kunci rahsia.

## Tukar kandungan lain

| Nak tukar | Edit fail |
|---|---|
| Nama brand, tagline, nombor WhatsApp | `src/lib/site.ts` |
| Tema warna yang boleh dipilih | `THEMES` dalam `src/data/bundles.ts` |

Nombor WhatsApp: format kod negara + nombor tanpa `+` (contoh `601127301938`).
Boleh override guna environment variable `NEXT_PUBLIC_WHATSAPP_NUMBER`.

## Komponen hero

Hero home ialah `src/components/ui/bundle-product-hero.tsx` (diadaptasi daripada komponen "Sneaker Product Hero",
dianimasi dengan [GSAP](https://gsap.com), lesen "Standard no charge"). Folder `components/ui` ialah konvensyen shadcn:
`components.json` di root memberitahu `npx shadcn add ...` supaya letak komponen di situ.
`src/components/ShowcaseHero.tsx` menyambungkan data bundle premium ke komponen itu dan buka WhatsApp bila butang order ditekan.

Rating dan review sengaja kosong. Isi `rating` dan `reviews` pada komponen hanya bila ada review sebenar.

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
