import { ShowcaseHero } from "@/components/ShowcaseHero";
import { PieceShowcase } from "@/components/PieceShowcase";

const steps = [
  { title: "Pilih helai", body: "Semak saiz tag, ukuran dan keadaan baju. Setiap helai ada satu je." },
  { title: "Tekan Order di WhatsApp", body: "Mesej order dah siap terisi. Kau cuma hantar." },
  { title: "Sahkan dan bayar", body: "Kami sahkan stok, bagi maklumat bayaran, lepas tu pos ke alamat kau." },
];

export default function Home() {
  return (
    <>
      <ShowcaseHero />

      {/* Bundle harian: helai preloved */}
      <section id="bundle" className="mx-auto w-full max-w-[1500px] scroll-mt-4 px-5 py-20 lg:px-[4vw] lg:py-28">
        <p className="text-[.72rem] font-extrabold uppercase tracking-[.32em] text-gold">Bundle harian</p>
        <h2 className="mt-2 font-serif text-[clamp(2.6rem,8vw,5.5rem)] font-black leading-[.92] tracking-[-0.025em]">
          Satu helai,
          <br />
          satu stok.
        </h2>
        <p className="mt-4 max-w-prose text-lg text-paper/70">Baju preloved pilihan, dah dicuci dan diukur. Siapa cepat dia dapat.</p>
        <PieceShowcase />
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
