"use client";

import { useMemo } from "react";
import BundleProductHero, { type ProductVariant, type ProductView } from "@/components/ui/bundle-product-hero";
import { heroTitle, heroWorld, type Bundle } from "@/data/bundles";
import { useBundles } from "@/lib/bundles-store";
import { flatLay } from "@/lib/flatlay";
import { asset, bundleHref, formatRM, whatsappLink } from "@/lib/site";

// Setiap bundle premium jadi satu "warna" dalam hero produk.
// Gambar: guna foto yang diupload dari /admin/ kalau ada, kalau tak guna flat-lay SVG sementara.
function toVariant(b: Bundle): ProductVariant {
  const world = heroWorld(b);
  const fl = flatLay(b);
  const main = b.photos?.main ? asset(b.photos.main) : fl.src;
  const itemPhotos = b.photos?.items ?? [];

  const gallery: ProductView[] = [{ src: main, label: "Semua item" }];
  b.items.forEach((item, i) => {
    const photo = itemPhotos[i];
    if (photo) gallery.push({ src: asset(photo), label: item.name });
    else if (!b.photos?.main) gallery.push({ src: main, label: item.name, focus: fl.centers[i], zoom: 2.3 });
  });

  return {
    id: b.slug,
    name: heroTitle(b)[0],
    title: b.name,
    eyebrow: b.badge || "Premium Showcase",
    description: `${b.tagline} ${b.description}`.trim(),
    href: bundleHref(b.slug),
    swatch: world.inner,
    tint: world.inner,
    src: main,
    gallery,
    price: b.price,
    compareAt: b.compareAt || undefined,
  };
}

export function ShowcaseHero() {
  const { bundles } = useBundles();
  const variants = useMemo(
    () => bundles.filter((b) => b.tier === "premium" && !b.hidden).map(toVariant),
    [bundles],
  );

  if (variants.length === 0) {
    return (
      <section className="mx-auto flex min-h-[60svh] w-full max-w-[1500px] flex-col justify-center px-5 pb-16 pt-32 lg:px-[4vw]">
        <h1 className="font-serif text-[clamp(2.8rem,8vw,6rem)] font-black leading-[.92] tracking-[-0.025em]">
          Premium Showcase
        </h1>
        <p className="mt-4 max-w-prose text-lg text-paper/70">Bundle premium akan datang. Lihat bundle harian di bawah.</p>
      </section>
    );
  }

  return (
    <BundleProductHero
      key={variants.map((v) => v.id).join("|")}
      variants={variants}
      className="hero-grain hero-vignette"
      onAddToCart={({ variant, size, price }) => {
        const message =
          `Salam, saya nak order bundle:\n\n` +
          `Bundle: ${variant.title}\n` +
          `Saiz: ${size}\n` +
          `Kuantiti: 1\n` +
          `Jumlah: ${formatRM(price)}\n\n` +
          `Terima kasih.`;
        window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
      }}
    />
  );
}
