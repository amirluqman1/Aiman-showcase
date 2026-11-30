"use client";

import { useState } from "react";
import { formatRM, whatsappLink } from "@/lib/site";

const sizes = ["S", "M", "L", "XL", "XXL"] as const;

export function OrderPanel({ name, price, compareAt }: { name: string; price: number; compareAt: number }) {
  const [size, setSize] = useState<(typeof sizes)[number]>("M");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");

  const total = price * qty;
  const message =
    `Salam, saya nak order bundle:\n\n` +
    `Bundle: ${name}\n` +
    `Saiz: ${size}\n` +
    `Kuantiti: ${qty}\n` +
    `Jumlah: ${formatRM(total)}\n` +
    (note.trim() ? `Catatan: ${note.trim()}\n` : "") +
    `\nTerima kasih.`;

  return (
    <div className="border border-ink/20 bg-paper p-5 text-ink sm:p-6">
      <fieldset>
        <legend className="font-medium">Saiz</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {sizes.map((s) => (
            <label key={s} className="cursor-pointer">
              <input
                type="radio"
                name="size"
                value={s}
                checked={size === s}
                onChange={() => setSize(s)}
                className="peer sr-only"
              />
              <span className="inline-flex h-11 min-w-12 items-center justify-center border border-ink/30 px-3 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass">
                {s}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex items-center gap-3">
        <span className="font-medium">Kuantiti</span>
        <div className="flex items-center border border-ink/30">
          <button
            type="button"
            aria-label="Kurangkan kuantiti"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="h-11 w-11 text-xl"
          >
            −
          </button>
          <span aria-live="polite" className="w-10 text-center">
            {qty}
          </span>
          <button
            type="button"
            aria-label="Tambah kuantiti"
            onClick={() => setQty((q) => Math.min(20, q + 1))}
            className="h-11 w-11 text-xl"
          >
            +
          </button>
        </div>
      </div>

      <label className="mt-5 block">
        <span className="font-medium">Catatan (pilihan)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={120}
          placeholder="Contoh: seluar saiz 32, warna biru tua"
          className="mt-2 w-full border border-ink/30 bg-transparent px-3 py-2.5"
        />
      </label>

      <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
        <span className="font-serif text-4xl">{formatRM(total)}</span>
        <span className="text-ink/50 line-through">{formatRM(compareAt * qty)}</span>
      </p>

      <a
        href={whatsappLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex w-full items-center justify-center rounded-full bg-ink px-6 py-3.5 font-medium text-paper"
      >
        Order di WhatsApp
      </a>
      <p className="mt-3 text-sm text-ink/60">
        Butang ni buka WhatsApp dengan mesej order yang dah siap diisi. Kau cuma perlu hantar.
      </p>
    </div>
  );
}
