"use client";

import { useEffect, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BundleVisual } from "@/components/BundleVisual";
import { OrderPanel } from "@/components/OrderPanel";
import { getBundle, heroWorld, totalPieces } from "@/data/bundles";
import { useBundles } from "@/lib/bundles-store";
import { bundleHref, formatRM, site } from "@/lib/site";

// Satu halaman statik untuk semua bundle: slug dibaca daripada ?s= supaya bundle baru
// yang ditambah dari /admin/ terus mempunyai halaman tanpa perlu build semula.
export function BundleDetail() {
  const slug = useSearchParams().get("s");
  const { bundles, loaded } = useBundles();
  const bundle = getBundle(bundles, slug);

  useEffect(() => {
    document.title = bundle ? `${bundle.name} | ${site.name}` : site.name;
  }, [bundle]);

  if (!bundle) {
    return (
      <div className="mx-auto w-full max-w-[1500px] px-5 pb-24 pt-32 lg:px-[4vw]">
        <h1 className="font-serif text-4xl font-black sm:text-6xl">{loaded ? "Bundle tak dijumpai" : "Memuatkan..."}</h1>
        {loaded && (
          <p className="mt-4 text-paper/70">
            Bundle ini mungkin sudah dibuang.{" "}
            <Link href="/#bundle" className="underline underline-offset-4">
              Lihat semua bundle
            </Link>
          </p>
        )}
      </div>
    );
  }

  const premium = bundle.tier === "premium";
  const world = heroWorld(bundle);
  const others = bundles.filter((b) => b.slug !== bundle.slug && b.tier === bundle.tier && !b.hidden);

  // Bundle premium guna dunia warna sendiri (sama dengan hero); bundle biasa guna latar gelap neutral.
  const backdrop: CSSProperties = premium
    ? { background: `radial-gradient(circle at 30% 18%, ${world.mid} 0%, ${world.outer} 62%)` }
    : { background: "radial-gradient(circle at 30% 18%, #2a211b 0%, #0c0907 62%)" };

  return (
    <div style={backdrop}>
      <div className="mx-auto w-full max-w-[1500px] px-5 pb-16 pt-28 lg:px-[4vw] lg:pb-24">
        <Link href={premium ? "/showcase" : "/#bundle"} className="underline underline-offset-4">
          {premium ? "Kembali ke Premium Showcase" : "Kembali ke semua bundle"}
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <BundleVisual bundle={bundle} className="mx-auto w-full max-w-md rounded-md lg:max-w-none" />
          </div>

          <div>
            {bundle.badge && (
              <span className="inline-block rounded-full border border-gold px-3 py-1 text-sm text-gold">{bundle.badge}</span>
            )}
            <h1 className="mt-3 font-serif text-[clamp(2.8rem,7vw,5.5rem)] font-black leading-[.92] tracking-[-0.025em]">
              {bundle.name}
            </h1>
            <p className="mt-3 text-lg text-paper/75">{bundle.tagline}</p>
            <p className="mt-6 max-w-prose text-paper/90">{bundle.description}</p>

            <h2 className="mt-8 text-xl font-bold">Dalam bundle ({totalPieces(bundle)} pcs)</h2>
            <ul className="mt-2 max-w-md">
              {bundle.items.map((item) => (
                <li key={item.name} className="flex justify-between border-b border-paper/15 py-2">
                  <span>{item.name}</span>
                  <span className="text-gold">×{item.qty}</span>
                </li>
              ))}
            </ul>

            {bundle.perks.length > 0 && (
              <ul className="mt-6 list-disc pl-5 text-paper/80">
                {bundle.perks.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}

            <div className="mt-8">
              <OrderPanel name={bundle.name} price={bundle.price} compareAt={bundle.compareAt || bundle.price} />
              {bundle.compareAt > bundle.price && (
                <p className="mt-3 text-sm text-paper/60">
                  Beli satu-satu: {formatRM(bundle.compareAt)}. Harga bundle jimat {formatRM(bundle.compareAt - bundle.price)}.
                </p>
              )}
            </div>
          </div>
        </div>

        {others.length > 0 && (
          <div className="mt-16 border-t border-paper/15 pt-8">
            <h2 className="font-serif text-3xl font-black">Bundle lain</h2>
            <ul className="mt-4 flex flex-col gap-2">
              {others.map((b) => (
                <li key={b.slug}>
                  <Link href={bundleHref(b.slug)} className="underline underline-offset-4">
                    {b.name}
                  </Link>{" "}
                  <span className="text-paper/60">{formatRM(b.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
