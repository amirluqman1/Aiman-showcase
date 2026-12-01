import Link from "next/link";
import { BundleVisual } from "@/components/BundleVisual";
import type { Bundle } from "@/data/bundles";
import { bundleHref, formatRM } from "@/lib/site";

// Paparan besar satu bundle premium. Direka untuk diletak atas latar `bg-deep`.
export function PremiumFeature({ bundle, reverse = false }: { bundle: Bundle; reverse?: boolean }) {
  return (
    <article
      className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-16 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}
    >
      <BundleVisual bundle={bundle} className="mx-auto w-full max-w-md" />
      <div>
        {bundle.badge && (
          <span className="inline-block border border-brass px-3 py-1 text-sm text-brass">{bundle.badge}</span>
        )}
        <h3 className="mt-4 font-serif text-4xl font-black tracking-[-0.02em] sm:text-6xl">{bundle.name}</h3>
        <p className="mt-3 max-w-prose text-lg text-paper/75">{bundle.tagline}</p>

        <ul className="mt-6 max-w-md">
          {bundle.items.map((item) => (
            <li key={item.name} className="flex justify-between border-b border-paper/15 py-2">
              <span>{item.name}</span>
              <span className="text-brass">×{item.qty}</span>
            </li>
          ))}
        </ul>

        <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
          <span className="font-serif text-4xl">{formatRM(bundle.price)}</span>
          <span className="text-paper/50 line-through">{formatRM(bundle.compareAt)}</span>
          <span className="text-brass">Jimat {formatRM(bundle.compareAt - bundle.price)}</span>
        </p>

        <Link
          href={bundleHref(bundle.slug)}
          className="mt-6 inline-flex rounded-full bg-paper px-6 py-3 font-medium text-deep"
        >
          Pilih saiz dan order
        </Link>
      </div>
    </article>
  );
}
