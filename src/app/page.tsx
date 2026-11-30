import Link from "next/link";
import { BundleVisual } from "@/components/BundleVisual";
import { PremiumFeature } from "@/components/PremiumFeature";
import { premiumBundles, standardBundles, totalPieces } from "@/data/bundles";
import { formatRM } from "@/lib/site";

const steps = [
  { title: "Pilih bundle dan saiz", body: "Semak senarai item dalam bundle, pilih saiz dan kuantiti." },
  { title: "Tekan Order di WhatsApp", body: "Mesej order dah siap terisi. Kau cuma hantar." },
  { title: "Sahkan dan bayar", body: "Kami sahkan stok, bagi maklumat bayaran, lepas tu pos ke alamat kau." },
];

export default function Home() {
  const hero = premiumBundles[0];

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <h1 className="font-serif text-5xl leading-[1.05] sm:text-7xl">Satu bundle, terus siap berpakaian.</h1>
          <p className="mt-6 max-w-prose text-lg text-ink/75">
            Baju, seluar dan aksesori yang dah dipadankan untuk kau. Pilih bundle, hantar order di WhatsApp, kami
            uruskan selebihnya.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/showcase" className="rounded-full bg-ink px-6 py-3 font-medium text-paper">
              Lihat Premium Showcase
            </Link>
            <Link href="/#bundle" className="rounded-full border border-ink/30 px-6 py-3 font-medium">
              Semua bundle
            </Link>
          </div>
        </div>
        <Link href={`/bundle/${hero.slug}`} className="group block">
          <BundleVisual bundle={hero} animate className="mx-auto w-full max-w-sm lg:max-w-none" />
          <p className="mt-3 flex items-baseline justify-between gap-4">
            <span className="font-serif text-2xl group-hover:underline underline-offset-4">{hero.name}</span>
            <span>{formatRM(hero.price)}</span>
          </p>
        </Link>
      </section>

      {/* Premium Showcase */}
      <section id="showcase" className="bg-deep text-paper">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <h2 className="font-serif text-4xl sm:text-6xl">Premium Showcase</h2>
          <p className="mt-4 max-w-prose text-lg text-paper/75">
            Bundle terhad dengan fabrik dan potongan terbaik kami. Setiap set dipadankan siap-siap dan dihantar dalam
            gift box.
          </p>
          <div className="mt-12">
            <PremiumFeature bundle={premiumBundles[0]} />
          </div>
          <div className="mt-14 border-t border-paper/15 pt-8">
            <p className="text-paper/75">Ada {premiumBundles.length} bundle premium semuanya.</p>
            <Link
              href="/showcase"
              className="mt-3 inline-flex rounded-full border border-paper/40 px-6 py-3 font-medium"
            >
              Lihat semua bundle premium
            </Link>
          </div>
        </div>
      </section>

      {/* Bundle biasa */}
      <section id="bundle" className="mx-auto w-full max-w-6xl scroll-mt-4 px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="font-serif text-4xl sm:text-5xl">Bundle harian</h2>
        <p className="mt-3 max-w-prose text-ink/70">Harga bundle lebih jimat berbanding beli satu-satu.</p>
        <ul className="mt-10">
          {standardBundles.map((b) => (
            <li key={b.slug}>
              <Link
                href={`/bundle/${b.slug}`}
                className="group grid grid-cols-[88px_1fr] items-center gap-x-5 gap-y-3 border-t border-ink/15 py-6 sm:grid-cols-[120px_1fr_auto] sm:gap-x-8"
              >
                <BundleVisual bundle={b} compact className="w-[88px] sm:w-[120px]" />
                <div>
                  <h3 className="font-serif text-2xl underline-offset-4 group-hover:underline sm:text-3xl">{b.name}</h3>
                  <p className="mt-1 text-ink/70">{b.tagline}</p>
                  <p className="mt-2 text-sm text-ink/60">
                    {totalPieces(b)} pcs: {b.items.map((i) => `${i.qty} ${i.name}`).join(", ")}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:text-right">
                  <p className="font-serif text-3xl">{formatRM(b.price)}</p>
                  <p className="text-sm text-ink/60">
                    <span className="line-through">{formatRM(b.compareAt)}</span> Jimat {formatRM(b.compareAt - b.price)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
          <li className="border-t border-ink/15" aria-hidden="true" />
        </ul>
      </section>

      {/* Cara order */}
      <section id="cara-order" className="scroll-mt-4 bg-mist">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <h2 className="font-serif text-4xl sm:text-5xl">Cara order</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="font-serif text-5xl text-ink/40">{i + 1}</span>
                <h3 className="mt-2 text-xl font-medium">{s.title}</h3>
                <p className="mt-2 text-ink/75">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
