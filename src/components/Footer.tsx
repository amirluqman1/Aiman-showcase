import Link from "next/link";
import { site, whatsappLink } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-paper/15">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between lg:px-[4vw]">
        <div>
          <p className="font-serif text-3xl font-black tracking-[-0.02em]">{site.name}</p>
          <p className="mt-1 text-paper/70">{site.tagline}</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <a
            href={whatsappLink("Salam, saya nak tanya pasal bundle baju.")}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            WhatsApp kami
          </a>
          <Link href="/showcase" className="underline underline-offset-4">
            Premium Showcase
          </Link>
        </div>
      </div>
    </footer>
  );
}
