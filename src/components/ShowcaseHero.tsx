"use client";

import BundleProductHero, { type ProductVariant, type ProductView } from "@/components/ui/bundle-product-hero";
import { heroTitle, heroWorld, premiumBundles } from "@/data/bundles";
import { flatLay } from "@/lib/flatlay";
import { asset, formatRM, whatsappLink } from "@/lib/site";

// Setiap bundle premium jadi satu "warna" dalam hero produk.
// Gambar: guna foto sebenar (`photos` dalam bundles.ts) kalau ada, kalau tak guna flat-lay SVG sementara.
const variants: ProductVariant[] = premiumBundles.map((b) => {
  const world = heroWorld(b);
  const fl = flatLay(b);
  const main = b.photos?.main ? asset(b.photos.main) : fl.src;
  const itemPhotos = b.photos?.items ?? [];

  const gallery: ProductView[] = [{ src: main, label: "Semua item" }];
  b.items.forEach((item, i) => {
    if (itemPhotos[i]) gallery.push({ src: asset(itemPhotos[i]), label: item.name });
    else if (!b.photos?.main) gallery.push({ src: main, label: item.name, focus: fl.centers[i], zoom: 2.3 });
  });

  return {
    id: b.slug,
    name: heroTitle(b)[0],
    title: b.name,
    eyebrow: b.badge ?? "Premium Showcase",
    description: `${b.tagline} ${b.description}`,
    href: `/bundle/${b.slug}`,
    swatch: world.inner,
    tint: world.inner,
    src: main,
    gallery,
    price: b.price,
    compareAt: b.compareAt,
  };
});

export function ShowcaseHero() {
  return (
    <BundleProductHero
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
