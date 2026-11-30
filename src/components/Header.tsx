import Link from "next/link";
import { site, whatsappLink } from "@/lib/site";

// Header lut sinar, terapung atas hero.
export function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-5 py-5 lg:px-[4vw]">
        <Link href="/" className="font-serif text-3xl font-black tracking-[-0.02em]">
          {site.name}
        </Link>
        <nav
          aria-label="Utama"
          className="flex items-center gap-1 rounded-full border border-paper/20 bg-paper/[.07] p-1 text-sm backdrop-blur-md sm:text-base"
        >
          <Link href="/showcase" className="rounded-full px-3.5 py-2 hover:bg-paper/10 sm:px-5">
            Showcase
          </Link>
          <Link href="/#bundle" className="rounded-full px-3.5 py-2 hover:bg-paper/10 sm:px-5">
            Bundle
          </Link>
          <a
            href={whatsappLink("Salam, saya nak tanya pasal bundle baju.")}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-full bg-gold px-5 py-2 font-semibold text-ink md:inline-flex"
          >
            WhatsApp
          </a>
        </nav>
      </div>
    </header>
  );
}
