"use client";

import Link from "next/link";
import { useMemo } from "react";
import { FlipGallery, type FlipItem } from "@/components/ui/flip-gallery";
import { heroWorld, type Bundle } from "@/data/bundles";
import { useBundles } from "@/lib/bundles-store";
import { flatLay } from "@/lib/flatlay";
import { asset, formatRM, whatsappLink } from "@/lib/site";

// Hero homepage: galeri Flip yang tunjuk bundle (premium dulu, lepas tu harian), maksimum 5.
// 5 ialah jumlah paling kemas: 1 gambar besar + 4 thumbnail.
const MAX = 5;

// Foto stok Unsplash sementara, dipakai ikut giliran selagi bundle belum ada foto yang diupload dari /admin/.
const STOCK = [
  "photo-1507679799987-c73779587ccf",
  "photo-1593030761757-71fae45fa0e7",
  "photo-1490114538077-0a7f8cb49891",
  "photo-1596755094514-f87e34085b2c",
  "photo-1489987707025-afc232f7ea0f",
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`);

/** Poster flat-lay atas latar warna tema bundle. Sentiasa ada, jadi jadi sandaran kalau foto gagal dimuat. */
function poster(b: Bundle): string {
  const w = heroWorld(b);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200">` +
    `<defs><radialGradient id="bg" cx=".5" cy=".45" r=".75">` +
    `<stop offset="0" stop-color="${w.inner}"/><stop offset=".55" stop-color="${w.mid}"/><stop offset="1" stop-color="${w.outer}"/>` +
    `</radialGradient></defs><rect width="1600" height="1200" fill="url(#bg)"/>` +
    `<image href="${flatLay(b).src}" x="0" y="150" width="1600" height="900"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function toItem(b: Bundle, i: number): FlipItem {
  const fallback = poster(b);
  const src = b.photos?.main ? asset(b.photos.main) : (STOCK[i % STOCK.length] ?? fallback);
  return {
    src,
    fallback,
    title: b.name,
    note: `${formatRM(b.price)} · ${b.tagline}`,
    alt: b.items.map((it) => `${it.qty}× ${it.name}`).join(", "),
  };
}

export function ShowcaseHero() {
  const { bundles } = useBundles();
  const picks = useMemo(() => {
    const visible = bundles.filter((b) => !b.hidden);
    return [...visible.filter((b) => b.tier === "premium"), ...visible.filter((b) => b.tier !== "premium")].slice(0, MAX);
  }, [bundles]);
  const items = useMemo(() => picks.map(toItem), [picks]);

  return (
    <section className="relative mx-auto w-full max-w-[1500px] px-5 pb-16 pt-28 lg:px-[4vw] lg:pb-24 lg:pt-28">
      <div className="mb-8 flex flex-col gap-6 lg:mb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[.72rem] font-extrabold uppercase tracking-[.32em] text-gold">Premium Showcase</p>
          <h1 className="mt-2 font-serif text-[clamp(2.6rem,5vw,4.5rem)] font-black leading-[.92] tracking-[-0.025em]">
            Siap padan. <br className="lg:hidden" />
            <span className="text-paper/45">Tinggal pakai.</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/showcase" className="inline-flex rounded-full bg-paper px-6 py-3 font-semibold text-ink">
            Lihat koleksi premium
          </Link>
          <a
            href={whatsappLink("Salam, saya nak tanya pasal bundle baju.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-full border border-paper/30 px-6 py-3 font-semibold hover:bg-paper/10"
          >
            Tanya di WhatsApp
          </a>
        </div>
      </div>

      {items.length > 0 ? (
        <FlipGallery
          // Bilangan atau susunan bundle berubah (data Neon sampai): mula semula supaya slot betul.
          key={picks.map((b) => b.slug).join("|")}
          items={items}
          interval={4.5}
          labels={{ gallery: "Galeri bundle", prev: "Sebelum", next: "Seterus", show: "Tunjuk", of: "daripada" }}
        />
      ) : (
        <p className="text-lg text-paper/70">Bundle akan datang.</p>
      )}
    </section>
  );
}
