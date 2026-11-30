"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { BundleVisual } from "@/components/BundleVisual";
import { GarmentSvg, garmentFor } from "@/components/garments";
import { heroTitle, heroWorld, type Bundle } from "@/data/bundles";
import { asset, formatRM } from "@/lib/site";

const EASE = [0.16, 1, 0.3, 1] as const;

// Susunan bahan terapung mengelilingi tengah. Cukup untuk 3 hingga 6 item.
function ringPositions(n: number) {
  const size = n <= 4 ? 40 : 32;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - (3 * Math.PI) / 4;
    return {
      x: 50 + Math.cos(a) * 30 - size / 2,
      y: 50 + Math.sin(a) * 28 - size / 2,
      size,
      depth: 0.5 + (i % 3) * 0.35, // makin besar makin "dekat" dan makin laju bergerak
      rotate: ((i * 41) % 36) - 18,
      delay: i * 0.9,
    };
  });
}

function Floater({
  x,
  y,
  size,
  depth,
  rotate,
  delay,
  sx,
  sy,
  children,
}: {
  x: number;
  y: number;
  size: number;
  depth: number;
  rotate: number;
  delay: number;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  children: ReactNode;
}) {
  const tx = useTransform(sx, (v) => v * depth * 26);
  const ty = useTransform(sy, (v) => v * depth * 20);
  return (
    <motion.div
      aria-hidden="true"
      className="absolute"
      style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, x: tx, y: ty, rotate }}
    >
      <div className="drift" style={{ animationDelay: `${delay}s`, filter: "drop-shadow(0 22px 22px rgb(0 0 0 / .5))" }}>
        {children}
      </div>
    </motion.div>
  );
}

export function Hero({ bundles }: { bundles: Bundle[] }) {
  const [index, setIndex] = useState(0);
  const b = bundles[index];
  const world = heroWorld(b);
  const [line1, line2] = heroTitle(b);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  // Parallax tetikus (desktop sahaja)
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 55, damping: 18 });
  const sy = useSpring(py, { stiffness: 55, damping: 18 });

  // Parallax skrol: produk naik perlahan, teks pudar
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    py.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  }

  const go = (delta: number) => setIndex((i) => (i + delta + bundles.length) % bundles.length);
  const dur = (s: number) => (reduce ? 0 : s);
  const positions = ringPositions(b.items.length);
  const count = String(index + 1).padStart(2, "0");
  const total = String(bundles.length).padStart(2, "0");

  return (
    <section
      ref={ref}
      aria-label="Premium Showcase"
      onPointerMove={onPointerMove}
      className="hero-world hero-grain hero-vignette relative isolate min-h-[100svh] overflow-hidden"
      style={{ "--bg-inner": world.inner, "--bg-mid": world.mid, "--bg-outer": world.outer } as CSSProperties}
    >
      <div className="relative z-10 mx-auto grid min-h-[100svh] w-full max-w-[1500px] grid-cols-[minmax(0,1fr)] items-center gap-y-2 px-5 pb-20 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.75fr)] lg:gap-x-6 lg:px-[4vw] lg:pb-16 lg:pt-28">
        {/* Kiri: tajuk dan butang */}
        <motion.div style={{ opacity: copyOpacity }} className="order-1 text-center lg:text-left">
          <p className="text-[.72rem] font-extrabold uppercase tracking-[.32em] text-gold">Premium Showcase</p>
          <h1
            aria-label={b.name}
            className="mt-2 font-serif text-[clamp(3rem,14vw,5.4rem)] font-black leading-[.92] tracking-[-0.025em] lg:text-[clamp(3.6rem,5.6vw,7rem)]"
          >
            <span className="block overflow-hidden pb-[.12em]">
              <motion.span
                key={`${b.slug}-1`}
                aria-hidden="true"
                className="outline-text block"
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{ duration: dur(1), ease: EASE }}
              >
                {line1}
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-[.12em]">
              <motion.span
                key={`${b.slug}-2`}
                aria-hidden="true"
                className="block"
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{ duration: dur(1), ease: EASE, delay: dur(0.12) }}
              >
                {line2}
              </motion.span>
            </span>
          </h1>

          <p aria-live="polite" className="mx-auto mt-4 max-w-[34ch] text-lg text-paper/75 lg:mx-0">
            {b.tagline}
          </p>

          <ul className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
            {b.items.map((item) => (
              <li
                key={item.name}
                className="rounded-full border border-paper/20 px-3 py-1.5 text-[.66rem] font-bold uppercase tracking-[.14em] text-paper/70"
              >
                {item.name} ×{item.qty}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 lg:justify-start">
            <p className="flex items-baseline gap-3">
              <span className="font-serif text-4xl font-black">{formatRM(b.price)}</span>
              <span className="text-paper/50 line-through">{formatRM(b.compareAt)}</span>
            </p>
            <Link href={`/bundle/${b.slug}`} className="rounded-full bg-gold px-6 py-3 font-bold text-ink">
              Lihat bundle
            </Link>
          </div>
        </motion.div>

        {/* Tengah: produk dan bahan terapung */}
        <motion.div style={{ y: stageY }} className="order-2 mx-auto w-full max-w-[min(88vw,620px)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={b.slug}
              role="img"
              aria-label={`${b.name}: ${b.items.map((i) => `${i.qty} ${i.name}`).join(", ")}`}
              className="relative aspect-square"
              initial={reduce ? false : { opacity: 0, scale: 1.14 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: dur(0.3) } }}
              transition={{ duration: dur(1.6), ease: EASE }}
            >
              {/* Cahaya di belakang produk */}
              <div
                aria-hidden="true"
                className="absolute inset-[6%] rounded-full"
                style={{ background: `radial-gradient(closest-side, ${world.accent}66, transparent 72%)`, filter: "blur(18px)" }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-[17%] rounded-full border"
                style={{ borderColor: `${world.accent}38` }}
              />

              {b.photos?.main && (
                <div className="absolute inset-[14%]" style={{ filter: "drop-shadow(0 30px 40px rgb(0 0 0 / .5))" }}>
                  <Image src={asset(b.photos.main)} alt="" fill priority unoptimized sizes="620px" className="object-contain" />
                </div>
              )}

              {b.items.map((item, i) => {
                const p = positions[i];
                const photo = b.photos?.items?.[i];
                return (
                  <Floater key={item.name} {...p} sx={sx} sy={sy}>
                    {photo ? (
                      <div className="relative aspect-square">
                        <Image src={asset(photo)} alt="" fill unoptimized sizes="260px" className="object-contain" />
                      </div>
                    ) : (
                      <GarmentSvg
                        kind={garmentFor(item.name)}
                        fill={world.accent}
                        fillOpacity={0.92 - i * 0.08}
                        className="block h-full w-full"
                      />
                    )}
                  </Floater>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Kanan: pilih bundle */}
        <div className="order-3 mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
          <p className="hidden text-right font-serif text-[clamp(2rem,3vw,3.2rem)] font-black leading-[.95] lg:block">
            Padan.
            <br />
            Kemas.
            <br />
            Siap.
          </p>
          <ul className="mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:mt-5 lg:flex-col lg:overflow-visible">
            {bundles.map((item, i) => {
              const active = i === index;
              return (
                <li key={item.slug} className="min-w-[230px] snap-start lg:min-w-0">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left backdrop-blur-md transition-colors ${
                      active ? "border-gold bg-paper/15" : "border-paper/20 bg-paper/[.07] hover:bg-paper/10"
                    }`}
                  >
                    <BundleVisual bundle={item} compact className="w-14 shrink-0 rounded-md" />
                    <span>
                      <span className="block font-bold">{item.name}</span>
                      <span className="block text-sm text-paper/70">{formatRM(item.price)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex items-center justify-center gap-4 lg:justify-end">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Bundle sebelumnya"
              className="grid h-11 w-11 place-items-center rounded-full border border-paper/25 bg-paper/[.07] text-lg backdrop-blur-md"
            >
              ←
            </button>
            <span className="text-sm font-bold tracking-[.14em] text-paper/70 tabular-nums">
              {count} / {total}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Bundle seterusnya"
              className="grid h-11 w-11 place-items-center rounded-full border border-paper/25 bg-paper/[.07] text-lg backdrop-blur-md"
            >
              →
            </button>
          </div>
        </div>
      </div>

      <a
        href="#bundle"
        className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 text-[.68rem] font-bold uppercase tracking-[.3em] text-paper/70 lg:block"
      >
        Leret ke bawah
      </a>
    </section>
  );
}
