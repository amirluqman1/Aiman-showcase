import Link from "next/link";
import { site, whatsappLink } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-ink/15">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="font-serif text-3xl tracking-wide">
          {site.name}
        </Link>
        <nav aria-label="Utama" className="flex items-center gap-5 text-sm sm:gap-8 sm:text-base">
          <Link href="/showcase" className="hover:underline underline-offset-4">
            Showcase
          </Link>
          <Link href="/#bundle" className="hover:underline underline-offset-4">
            Semua bundle
          </Link>
          <Link href="/#cara-order" className="hidden hover:underline underline-offset-4 sm:inline">
            Cara order
          </Link>
          <a
            href={whatsappLink("Salam, saya nak tanya pasal bundle baju.")}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-full bg-ink px-4 py-2 text-paper md:inline-flex"
          >
            Tanya di WhatsApp
          </a>
        </nav>
      </div>
    </header>
  );
}
