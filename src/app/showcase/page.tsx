import type { Metadata } from "next";
import { PremiumShowcaseList } from "@/components/PremiumShowcaseList";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Premium Showcase",
  description: "Bundle baju premium terhad: fabrik terbaik, siap dipadankan dan dihantar dalam gift box.",
};

export default function ShowcasePage() {
  return (
    <div className="bg-deep text-paper">
      <div className="mx-auto w-full max-w-[1500px] px-5 pb-16 pt-32 lg:px-[4vw] lg:pb-24">
        <h1 className="font-serif text-[clamp(3rem,9vw,7rem)] font-black leading-[.92] tracking-[-0.025em]">
          Premium Showcase
        </h1>
        <p className="mt-5 max-w-prose text-lg text-paper/75">
          Bundle terhad dengan fabrik dan potongan terbaik kami. Setiap set dipadankan siap-siap, jadi kau tak perlu
          fikir apa nak pakai dengan apa.
        </p>

        <PremiumShowcaseList />

        <div className="mt-24 border-t border-paper/15 pt-10">
          <h2 className="font-serif text-3xl sm:text-4xl">Nak set khas atau hadiah korporat?</h2>
          <p className="mt-3 max-w-prose text-paper/75">Bagitahu kami bajet dan bilangan, kami cadangkan susunan bundle.</p>
          <a
            href={whatsappLink("Salam, saya berminat nak tanya pasal set premium khas / hadiah korporat.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex rounded-full bg-paper px-6 py-3 font-medium text-deep"
          >
            Tanya di WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
