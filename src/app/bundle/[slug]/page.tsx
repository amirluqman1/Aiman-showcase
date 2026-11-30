import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BundleVisual } from "@/components/BundleVisual";
import { OrderPanel } from "@/components/OrderPanel";
import { bundles, getBundle, totalPieces } from "@/data/bundles";
import { formatRM } from "@/lib/site";

export function generateStaticParams() {
  return bundles.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata(props: PageProps<"/bundle/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const bundle = getBundle(slug);
  if (!bundle) return {};
  return { title: bundle.name, description: bundle.tagline };
}

export default async function BundlePage(props: PageProps<"/bundle/[slug]">) {
  const { slug } = await props.params;
  const bundle = getBundle(slug);
  if (!bundle) notFound();

  const premium = bundle.tier === "premium";
  const others = bundles.filter((b) => b.slug !== bundle.slug && b.tier === bundle.tier);

  return (
    <div className={premium ? "bg-deep text-paper" : ""}>
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:py-16">
        <Link href={premium ? "/showcase" : "/#bundle"} className="underline underline-offset-4">
          {premium ? "Kembali ke Premium Showcase" : "Kembali ke semua bundle"}
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <BundleVisual bundle={bundle} className="mx-auto w-full max-w-md lg:max-w-none" />
          </div>

          <div>
            {bundle.badge && (
              <span
                className={`inline-block border px-3 py-1 text-sm ${premium ? "border-brass text-brass" : "border-ink/40"}`}
              >
                {bundle.badge}
              </span>
            )}
            <h1 className="mt-3 font-serif text-5xl sm:text-6xl">{bundle.name}</h1>
            <p className={`mt-3 text-lg ${premium ? "text-paper/75" : "text-ink/75"}`}>{bundle.tagline}</p>
            <p className="mt-6 max-w-prose">{bundle.description}</p>

            <h2 className="mt-8 text-xl font-medium">Dalam bundle ({totalPieces(bundle)} pcs)</h2>
            <ul className="mt-2 max-w-md">
              {bundle.items.map((item) => (
                <li
                  key={item.name}
                  className={`flex justify-between border-b py-2 ${premium ? "border-paper/15" : "border-ink/15"}`}
                >
                  <span>{item.name}</span>
                  <span className={premium ? "text-brass" : "text-ink/70"}>×{item.qty}</span>
                </li>
              ))}
            </ul>

            <ul className={`mt-6 list-disc pl-5 ${premium ? "text-paper/80" : "text-ink/80"}`}>
              {bundle.perks.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>

            <div className="mt-8">
              <OrderPanel name={bundle.name} price={bundle.price} compareAt={bundle.compareAt} />
              <p className={`mt-3 text-sm ${premium ? "text-paper/60" : "text-ink/60"}`}>
                Beli satu-satu: {formatRM(bundle.compareAt)}. Harga bundle jimat {formatRM(bundle.compareAt - bundle.price)}.
              </p>
            </div>
          </div>
        </div>

        {others.length > 0 && (
          <div className={`mt-16 border-t pt-8 ${premium ? "border-paper/15" : "border-ink/15"}`}>
            <h2 className="font-serif text-3xl">Bundle lain</h2>
            <ul className="mt-4 flex flex-col gap-2">
              {others.map((b) => (
                <li key={b.slug}>
                  <Link href={`/bundle/${b.slug}`} className="underline underline-offset-4">
                    {b.name}
                  </Link>{" "}
                  <span className={premium ? "text-paper/60" : "text-ink/60"}>{formatRM(b.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
