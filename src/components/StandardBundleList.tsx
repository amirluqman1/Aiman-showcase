"use client";

import Link from "next/link";
import { BundleVisual } from "@/components/BundleVisual";
import { totalPieces } from "@/data/bundles";
import { useBundles } from "@/lib/bundles-store";
import { bundleHref, formatRM } from "@/lib/site";

// Senarai bundle harian (bukan premium) di halaman utama.
export function StandardBundleList() {
  const { bundles } = useBundles();
  const list = bundles.filter((b) => b.tier === "standard" && !b.hidden);

  if (list.length === 0) {
    return <p className="mt-10 text-paper/70">Belum ada bundle harian. Sila datang semula nanti.</p>;
  }

  return (
    <ul className="mt-12">
      {list.map((b) => (
        <li key={b.slug}>
          <Link
            href={bundleHref(b.slug)}
            className="group grid grid-cols-[88px_1fr] items-center gap-x-5 gap-y-3 border-t border-paper/15 py-6 sm:grid-cols-[120px_1fr_auto] sm:gap-x-8"
          >
            <BundleVisual bundle={b} compact className="w-[88px] rounded-md sm:w-[120px]" />
            <div>
              <h3 className="font-serif text-2xl font-black underline-offset-4 group-hover:underline sm:text-4xl">{b.name}</h3>
              <p className="mt-1 text-paper/70">{b.tagline}</p>
              <p className="mt-2 text-sm text-paper/55">
                {totalPieces(b)} pcs: {b.items.map((i) => `${i.qty} ${i.name}`).join(", ")}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 sm:text-right">
              <p className="font-serif text-3xl font-black">{formatRM(b.price)}</p>
              {b.compareAt > b.price && (
                <p className="text-sm text-paper/55">
                  <span className="line-through">{formatRM(b.compareAt)}</span> Jimat {formatRM(b.compareAt - b.price)}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
      <li className="border-t border-paper/15" aria-hidden="true" />
    </ul>
  );
}
