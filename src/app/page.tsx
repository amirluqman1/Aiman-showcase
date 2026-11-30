import Link from "next/link";
import { BundleVisual } from "@/components/BundleVisual";
import { Hero } from "@/components/Hero";
import { premiumBundles, standardBundles, totalPieces } from "@/data/bundles";
import { formatRM } from "@/lib/site";

const steps = [
  { title: "Pilih bundle dan saiz", body: "Semak senarai item dalam bundle, pilih saiz dan kuantiti." },
  { title: "Tekan Order di WhatsApp", body: "Mesej order dah siap terisi. Kau cuma hantar." },
  { title: "Sahkan dan bayar", body: "Kami sahkan stok, bagi maklumat bayaran, lepas tu pos ke alamat kau." },
];

export default function Home() {
  return (
    <>
      <Hero bundles={premiumBundles} />

      {/* Bundle harian */}
      <section id="bundle" className="mx-auto w-full max-w-[1500px] scroll-mt-4 px-5 py-20 lg:px-[4vw] lg:py-28">
        <p className="text-[.72rem] font-extrabold uppercase tracking-[.32em] text-gold">Bundle harian</p>
        <h2 className="mt-2 font-serif text-[clamp(2.6rem,8vw,5.5rem)] font-black leading-[.92] tracking-[-0.025em]">
          Jimat bila
          <br />
          beli sekali.
        </h2>
        <ul className="mt-12">
          {standardBundles.map((b) => (
            <li key={b.slug}>
              <Link
                href={`/bundle/${b.slug}`}
                className="group grid grid-cols-[88px_1fr] items-center gap-x-5 gap-y-3 border-t border-paper/15 py-6 sm:grid-cols-[120px_1fr_auto] sm:gap-x-8"
              >
                <BundleVisual bundle={b} compact className="w-[88px] rounded-md sm:w-[120px]" />
                <div>
                  <h3 className="font-serif text-2xl font-black underline-offset-4 group-hover:underline sm:text-4xl">
                    {b.name}
                  </h3>
                  <p className="mt-1 text-paper/70">{b.tagline}</p>
                  <p className="mt-2 text-sm text-paper/55">
                    {totalPieces(b)} pcs: {b.items.map((i) => `${i.qty} ${i.name}`).join(", ")}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:text-right">
                  <p className="font-serif text-3xl font-black">{formatRM(b.price)}</p>
                  <p className="text-sm text-paper/55">
                    <span className="line-through">{formatRM(b.compareAt)}</span> Jimat {formatRM(b.compareAt - b.price)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
          <li className="border-t border-paper/15" aria-hidden="true" />
        </ul>
      </section>

      {/* Cara order */}
      <section id="cara-order" className="scroll-mt-4 border-t border-paper/15 bg-deep">
        <div className="mx-auto w-full max-w-[1500px] px-5 py-20 lg:px-[4vw]">
          <h2 className="font-serif text-[clamp(2.4rem,6vw,4.5rem)] font-black leading-[.95] tracking-[-0.025em]">
            Cara order
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="font-serif text-6xl font-black text-gold/60">{i + 1}</span>
                <h3 className="mt-2 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-paper/70">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
