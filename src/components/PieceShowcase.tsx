"use client";

import { useRef, useState } from "react";
import { GarmentSvg, garmentFor } from "@/components/garments";
import { FlipCardStack, type FlipCardStackControls } from "@/components/ui/flip-card-stack";
import { measureText, type Piece } from "@/data/pieces";
import { useBundles } from "@/lib/bundles-store";
import { formatRM, whatsappLink } from "@/lib/site";

// Helai baju preloved di homepage: kad 3D yang flip dari satu baju ke baju seterusnya.
// Muka depan = foto baju. Muka belakang (nampak masa kad berpusing) = nama, saiz dan harga.
// Butiran penuh dan butang order ada di sebelah kad, ikut helai yang sedang di tengah.

function Photo({ p, blur = false }: { p: Piece; blur?: boolean }) {
  if (p.photo) {
    // eslint-disable-next-line @next/next/no-img-element -- data URL dari pangkalan data
    return <img src={p.photo} alt="" draggable={false} className={`absolute inset-0 size-full object-cover ${blur ? "scale-110 blur-xl" : ""}`} />;
  }
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#4a3b24,#120e08)]">
      <GarmentSvg kind={garmentFor(p.name)} fill="#f1e3c3" fillOpacity={0.85} className="h-[62%] w-[62%]" />
    </div>
  );
}

function orderMessage(p: Piece) {
  return (
    `Salam, saya berminat dengan helai ni:\n\n` +
    `${p.name}${p.brand ? ` (${p.brand})` : ""}\n` +
    (p.size ? `Saiz: ${p.size}\n` : "") +
    `Harga: ${formatRM(p.price)}\n\n` +
    `Masih ada?`
  );
}

export function PieceShowcase() {
  const { pieces } = useBundles();
  const [active, setActive] = useState(0);
  const stack = useRef<FlipCardStackControls>(null);
  const n = pieces.length;
  const p = pieces[Math.min(active, n - 1)];
  const pad = (v: number) => String(v).padStart(2, "0");

  if (n === 0 || !p) {
    return (
      <p className="mt-10 max-w-prose text-paper/70">
        Helai baru sedang disusun. Tanya kami di WhatsApp untuk stok terkini.
      </p>
    );
  }

  const measure = measureText(p);

  return (
    <div className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
      <FlipCardStack
        key={n}
        controls={stack}
        count={n}
        aspect={1.15}
        label="Helai baju"
        onActiveChange={setActive}
        className="h-[52svh] min-h-[400px] rounded-2xl bg-deep lg:h-[78svh] lg:max-h-[820px]"
        renderFront={(i) => {
          const it = pieces[i];
          return (
            <>
              <Photo p={it} />
              {it.sold && (
                <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1 text-xs font-extrabold tracking-[.2em] text-ink">SOLD</span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-paper">
                <span className="truncate text-sm font-semibold">{it.size ? `Saiz ${it.size}` : it.name}</span>
                <span className="font-serif text-xl font-black">{formatRM(it.price)}</span>
              </div>
            </>
          );
        }}
        renderBack={(i) => {
          const it = pieces[i];
          return (
            <>
              <Photo p={it} blur />
              <div className="absolute inset-0 bg-black/55" />
              <div className="absolute inset-x-0 top-4 h-8 bg-black/80" />
              <div className="absolute inset-x-5 bottom-4 text-paper">
                <p className="truncate font-serif text-lg font-black">{it.name}</p>
                <p className="mt-0.5 font-mono text-[11px] tracking-[.14em] text-paper/70">
                  {[it.size && `SAIZ ${it.size}`, formatRM(it.price), it.sold && "SOLD"].filter(Boolean).join(" • ")}
                </p>
              </div>
            </>
          );
        }}
      />

      {/* Butiran helai yang sedang di tengah. */}
      <div aria-live="polite">
        <p className="font-mono text-sm tabular-nums text-paper/55">
          {pad(Math.min(active, n - 1) + 1)} / {pad(n)}
        </p>
        <h3 className="mt-3 font-serif text-[clamp(2rem,4vw,3.25rem)] font-black leading-[.95] tracking-[-0.02em]">{p.name}</h3>
        {p.brand && <p className="mt-2 text-lg text-paper/75">{p.brand}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-paper/15 pt-6 text-sm">
          {p.size && (
            <div>
              <dt className="text-paper/55">Saiz tag</dt>
              <dd className="mt-0.5 text-base font-semibold">{p.size}</dd>
            </div>
          )}
          {measure && (
            <div>
              <dt className="text-paper/55">Ukuran</dt>
              <dd className="mt-0.5 text-base font-semibold">{measure}</dd>
            </div>
          )}
          {p.condition && (
            <div>
              <dt className="text-paper/55">Keadaan</dt>
              <dd className="mt-0.5 text-base font-semibold">{p.condition}</dd>
            </div>
          )}
        </dl>
        {p.note && <p className="mt-5 text-paper/70">{p.note}</p>}

        <p className="mt-6 font-serif text-4xl font-black">{formatRM(p.price)}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {p.sold ? (
            <span className="inline-flex rounded-full border border-paper/30 px-6 py-3 font-semibold text-paper/60">Dah sold</span>
          ) : (
            <a
              href={whatsappLink(orderMessage(p))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-full bg-gold px-6 py-3 font-bold text-ink"
            >
              Order di WhatsApp
            </a>
          )}
          {n > 1 && (
            <>
              <button type="button" onClick={() => stack.current?.go(-1)} className="rounded-full border border-paper/30 px-5 py-3 hover:bg-paper/10">
                Sebelum
              </button>
              <button type="button" onClick={() => stack.current?.go(1)} className="rounded-full border border-paper/30 px-5 py-3 hover:bg-paper/10">
                Seterus
              </button>
            </>
          )}
        </div>
        {n > 1 && <p className="mt-4 text-sm text-paper/50">Leret kad ke atas atau bawah untuk tengok helai lain.</p>}
      </div>
    </div>
  );
}
