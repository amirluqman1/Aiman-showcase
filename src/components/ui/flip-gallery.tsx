"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

gsap.registerPlugin(Flip, useGSAP);

export type FlipItem = {
  src: string;
  alt: string;
  title: string;
  note?: string;
  /** Gambar ganti kalau `src` gagal dimuat. */
  fallback?: string;
};

type Labels = { gallery: string; prev: string; next: string; show: string; of: string };

type Props = {
  items: FlipItem[];
  /** Seconds each picture stays before the gallery moves on by itself. 0 turns autoplay off. */
  interval?: number;
  /** How long the swap takes, in seconds. */
  duration?: number;
  /** Teks butang dan label skrin pembaca. */
  labels?: Partial<Labels>;
  className?: string;
};

const LABELS: Labels = { gallery: "Product gallery", prev: "Prev", next: "Next", show: "Show", of: "of" };

const RING = 2 * Math.PI * 15; // the autoplay ring's circumference (radius 15 in a 36 box)

/**
 * A product gallery: one large viewer beside big thumbnails of every other picture, no slot ever empty. Picking a
 * thumbnail (or Next, Prev, or the autoplay) swaps the two with GSAP Flip: the picture in the viewer shrinks into the
 * slot the chosen one leaves, while the chosen one grows into the viewer, both at once, each frame resizing around
 * its picture so the crop stays clean in flight. The title, a line and the count sit inside the viewer with Prev, Next
 * and a ring that fills as the autoplay counts down; it waits while you hover or focus it, or while it's off screen.
 *
 * Every picture lives in one layer over the layout for good, never rebuilt, and Flip.fit flies it onto whichever
 * place it belongs in, so nothing reloads or blanks mid-swap.
 *
 * Diubah suai untuk laman ini: tempat kosong gelap (laman gelap), bilangan baris thumbnail ikut bilangan gambar,
 * gambar ganti (`fallback`) bila gambar gagal dimuat, dan label boleh ditukar ke BM.
 * Nota: bilangan gambar dianggap tetap sepanjang hayat komponen. Kalau senarai berubah, beri `key` baharu.
 */
export function FlipGallery({ items, interval = 4.5, duration = 0.9, labels, className = "" }: Props) {
  const t = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const count = items.length;
  // Which picture is in the viewer, and which picture sits in each thumbnail slot.
  const [view, setView] = useState({ active: 0, slots: items.map((_, i) => i).slice(1) });
  // The picture the caption is showing: it changes halfway through the caption's own out-and-in, not at once.
  const [label, setLabel] = useState(0);
  const words = useRef<gsap.core.Timeline | null>(null);
  const placed = useRef(view); // what the layer was last fitted for
  const { active, slots } = view;

  const placeOf = (i: number, v: typeof view) => root.current!.querySelector<HTMLElement>(i === v.active ? "[data-viewer]" : `[data-slot="${v.slots.indexOf(i)}"]`)!;
  const frames = () => gsap.utils.toArray<HTMLElement>("[data-frame]", root.current);

  // Put every picture straight onto its place (first paint, resizes).
  const settle = useCallback(() => {
    if (!root.current) return;
    frames().forEach((f, i) => Flip.fit(f, placeOf(i, placed.current), { scale: false }));
  }, []);
  useEffect(() => {
    settle();
    const ro = new ResizeObserver(settle);
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, [settle]);

  // Gambar yang gagal sebelum React sempat pasang onError (halaman statik) tetap ditukar ke `fallback`.
  useEffect(() => {
    frames().forEach((f, i) => {
      const img = f.querySelector("img");
      const fb = items[i]?.fallback;
      if (img && fb && img.complete && img.naturalWidth === 0 && img.src !== fb) img.src = fb;
    });
  }, [items]);

  // Show a picture: it trades places with the one in the viewer.
  const show = useCallback(
    (target: number) => {
      const to = ((target % count) + count) % count;
      if (to === active || busy.current) return;
      setView((v) => ({ active: to, slots: v.slots.map((s) => (s === to ? v.active : s)) }));
    },
    [active, count],
  );

  // The swap: the old picture flies into the slot the chosen one left, the chosen one into the viewer, on top.
  useEffect(() => {
    if (!root.current || placed.current.active === view.active) return;
    const from = placed.current.active;
    placed.current = view;
    const fs = frames();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No flight to wait for: the caption changes straight away.
      queueMicrotask(() => setLabel(view.active));
      settle();
      return;
    }
    busy.current = true;
    gsap.set(fs[view.active], { zIndex: 3 });
    gsap.set(fs[from], { zIndex: 2 });
    Flip.fit(fs[from], placeOf(from, view), { scale: false, duration, ease: "power3.inOut" });
    Flip.fit(fs[view.active], placeOf(view.active, view), {
      scale: false,
      duration,
      ease: "power3.inOut",
      onComplete: () => {
        busy.current = false;
        gsap.set(fs, { zIndex: 1 });
      },
    });
    // The caption: the old words slide up and out, the text changes, the new words rise in. A new change cancels
    // whatever the last one was doing and starts from where the words are, so quick changes never stack or flicker.
    const lines = caption.current ? Array.from(caption.current.children) : [];
    words.current?.kill();
    words.current = gsap
      .timeline()
      .to(lines, { yPercent: -50, opacity: 0, duration: 0.25, ease: "power2.in", stagger: 0.03 })
      .add(() => setLabel(view.active))
      .fromTo(lines, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.06, immediateRender: false }, "+=0.15");
  }, [view, duration, settle]);

  // Autoplay: the ring fills over the interval, then the next picture comes in. Hovering or focusing the gallery, or
  // the gallery leaving the screen, pauses it where it is.
  const timer = useRef<gsap.core.Tween | null>(null);
  const paused = useRef({ hover: false, away: false });
  const started = useRef(false);
  useGSAP(
    () => {
      if (!ring.current) return;
      if (!interval || count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(ring.current, { strokeDashoffset: RING });
        return;
      }
      timer.current = gsap.fromTo(ring.current, { strokeDashoffset: RING }, { strokeDashoffset: 0, duration: interval, ease: "none", delay: started.current ? duration * 0.6 : 0, onComplete: () => show(active + 1) });
      started.current = true;
      if (paused.current.hover || paused.current.away) timer.current.pause();
      return () => {
        timer.current?.kill();
      };
    },
    { dependencies: [active, interval, show], revertOnUpdate: true },
  );
  const hold = () => {
    const p = paused.current;
    if (p.hover || p.away) timer.current?.pause();
    else timer.current?.resume();
  };
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      paused.current.away = !e.isIntersecting;
      hold();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // A hovered thumbnail's picture eases in a touch.
  const nudge = (slot: number, on: boolean) => {
    const img = frames()[slots[slot]]?.firstElementChild;
    if (img) gsap.to(img, { scale: on ? 1.06 : 1, duration: 0.7, ease: "power3.out" });
  };

  if (count === 0) return null;

  const it = items[label] ?? items[0];
  const pad = (v: number) => String(v).padStart(2, "0");
  const ctrl = "transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
  const rows = { "--rows": Math.max(slots.length, 1) } as CSSProperties;

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={t.gallery}
      onPointerEnter={() => ((paused.current.hover = true), hold())}
      onPointerLeave={() => ((paused.current.hover = false), hold())}
      onFocus={() => ((paused.current.hover = true), hold())}
      onBlur={() => ((paused.current.hover = false), hold())}
      className={`relative grid gap-3 lg:grid-cols-[minmax(0,1fr)_calc(70svh_*_0.725_+_1.2vw)] lg:gap-0 ${className}`}
    >
      {/* The viewer's place: as tall as the gallery on desktops. The picture on show is fitted over it; the caption
          and the controls sit inside it, over a soft fade. */}
      <div data-viewer className="relative aspect-[4/5] w-full bg-white/5 sm:aspect-[4/3] lg:aspect-auto lg:h-[70svh]">
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end bg-[linear-gradient(to_top,rgb(0_0_0/0.55),rgb(0_0_0/0)_45%)] p-[clamp(16px,2vw,28px)] text-white">
          <div className="flex items-end justify-between gap-6">
            <div ref={caption} className="min-w-0 overflow-hidden">
              <p className="text-[clamp(1.5rem,2.6vw,2.5rem)] leading-[1.02] font-medium tracking-[-0.03em]">{it.title}</p>
              {it.note && <p className="mt-1.5 text-[14px] leading-5 text-white/75">{it.note}</p>}
            </div>
            <div className="pointer-events-auto flex shrink-0 items-center gap-4 text-[14px] leading-5">
              <button type="button" onClick={() => show(active - 1)} className={`${ctrl} lg:hidden`}>
                {t.prev}
              </button>
              {/* The autoplay ring, with the count inside. */}
              <div className="relative grid size-11 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
                  <circle ref={ring} cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} />
                </svg>
                <span className="text-[12px] tabular-nums" aria-hidden="true">
                  {pad(active + 1)}
                </span>
              </div>
              <button type="button" onClick={() => show(active + 1)} className={`${ctrl} lg:hidden`}>
                {t.next}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right of the image: the gap holds Prev and Next side by side at the foot of the grid, then a single column of
          thumbnails filling the image's height. Below 1024px, just a row of square thumbnails. */}
      <div className="lg:flex lg:h-[70svh]">
        <div className="hidden flex-1 items-end justify-center gap-6 text-[14px] leading-5 lg:flex">
          <button type="button" onClick={() => show(active - 1)} className="transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
            {t.prev}
          </button>
          <button type="button" onClick={() => show(active + 1)} className="transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
            {t.next}
          </button>
        </div>
        <ul style={rows} className="grid grid-cols-4 gap-2 lg:h-full lg:w-[calc((70svh_-_2.4vw)/4*4/3*1.1)] lg:shrink-0 lg:grid-cols-1 lg:grid-rows-[repeat(var(--rows),minmax(0,1fr))] lg:gap-[0.8vw]">
          {slots.map((i, k) => (
            <li key={k} className="lg:min-h-0">
              <button
                type="button"
                data-slot={k}
                onClick={() => show(i)}
                onPointerEnter={() => nudge(k, true)}
                onPointerLeave={() => nudge(k, false)}
                aria-label={`${t.show} ${items[i].title}`}
                className="relative block aspect-square w-full bg-white/5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-current lg:aspect-auto lg:h-full"
              />
            </li>
          ))}
        </ul>
      </div>

      {/* The pictures, each fitted over its place and flown between them. They never rebuild, so nothing reloads. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {items.map((p, i) => (
          <div key={i} data-frame className="absolute top-0 left-0 z-[1] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- any source */}
            <img
              src={p.src}
              alt=""
              className="size-full object-cover"
              onError={(e) => {
                const img = e.currentTarget;
                if (p.fallback && img.src !== p.fallback) img.src = p.fallback;
              }}
            />
          </div>
        ))}
      </div>
      {/* The picture on show, for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {items[active].title}, {active + 1} {t.of} {count}. {items[active].alt}
      </p>
    </section>
  );
}

export default FlipGallery;
