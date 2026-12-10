"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";

/*
 * Flip Card Stack: timbunan kad 3D yang berpusing satu demi satu (gaya diambil daripada "3D Card Carousel" 21st.dev).
 * Kad aktif di tengah menghadap depan; kad sebelah terbalik ke atas/bawah dan tunjuk muka belakang.
 *
 * Berbeza dengan asal, ia TIDAK merampas scroll page:
 * - Seret/leret kad ke atas/bawah (atau kiri/kanan), dengan lontaran bila leret laju. Tetikus scroll page tetap bebas;
 *   dalam phone, page di-scroll dengan menyentuh di luar kotak kad (sebab itu kotak kad tak penuh skrin).
 * - Tekan kad atas/bawah untuk pergi ke situ, tekan kad tengah untuk `onSelect`.
 * - Papan kekunci (bila difokus): anak panah. Atau kawal dari luar melalui `controls`.
 * - Animasi berhenti bila kad dah diam atau bahagian ini keluar skrin, dan hormat "reduce motion".
 */

export type FlipCardStackControls = { go: (delta: number) => void; to: (index: number) => void };

type Props = {
  count: number;
  renderFront: (index: number) => ReactNode;
  renderBack: (index: number) => ReactNode;
  /** Lebar ÷ tinggi kad. */
  aspect?: number;
  onActiveChange?: (index: number) => void;
  onSelect?: (index: number) => void;
  controls?: Ref<FlipCardStackControls>;
  label?: string;
  className?: string;
};

const LAYERS = [-1.47, -0.73, 0, 0.73, 1.47];
const D = 1350; // perspektif

const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function FlipCardStack({ count, renderFront, renderBack, aspect = 1.25, onActiveChange, onSelect, controls, label = "Kad", className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const progress = useRef(0);
  const target = useRef(0);
  const lastInput = useRef(0);
  const mouse = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const drag = useRef<{ id: number; x: number; y: number; moved: number; v: number; t: number } | null>(null);
  const frame = useRef(0);
  const visible = useRef(true);
  const reduced = useRef(false);
  const active = useRef(0);
  const [size, setSize] = useState({ w: 300, h: 240, boxH: 640 });
  const sizeRef = useRef(size);
  const cb = useRef({ onActiveChange, onSelect });
  useLayoutEffect(() => {
    sizeRef.current = size;
    cb.current = { onActiveChange, onSelect };
  });

  // Lukis satu frame. Pulangkan true kalau masih bergerak.
  const draw = () => {
    const now = performance.now();
    if (!drag.current && now - lastInput.current > 180) target.current += (Math.round(target.current) - target.current) * 0.08;
    const k = reduced.current ? 1 : 0.1;
    progress.current += (target.current - progress.current) * k;
    const m = mouse.current;
    m.x += (m.tx - m.x) * 0.08;
    m.y += (m.ty - m.y) * 0.08;

    const { h: cardH, boxH } = sizeRef.current;
    const gap = 30;
    const peek = -55;
    for (let i = 0; i < count; i++) {
      const el = cards.current[i];
      if (!el) continue;
      let off = i - progress.current;
      while (off > count / 2) off -= count;
      while (off < -count / 2) off += count;
      const a = Math.abs(off);
      const sign = Math.sign(off);
      if (a > 3) {
        el.style.visibility = "hidden";
        continue;
      }
      el.style.visibility = "visible";

      let y: number, z: number, rot: number;
      const edge = (zz: number) => (boxH / 2 - peek) / (D / (D - zz)) - cardH / 2;
      if (a <= 1) {
        const t = smooth(a);
        y = t * (cardH + gap);
        z = 400 + t * (220 - 400);
        rot = t * 132;
      } else if (a <= 2) {
        const t = smooth(a - 1);
        y = cardH + gap + t * (edge(-60) - (cardH + gap));
        z = 220 + t * (-60 - 220);
        rot = 132 + t * (175 - 132);
      } else {
        const t = smooth(Math.min(a - 2, 1));
        const end = (boxH / 2 + 100) / (D / (D + 250)) + cardH / 2;
        y = edge(-60) + t * (end - edge(-60));
        z = -60 + t * (-250 + 60);
        rot = 175 + t * (195 - 175);
      }
      // Kad seterusnya di bawah, kad sebelum di atas.
      const centre = Math.max(0, 1 - a);
      const rx = sign * rot - m.y * 12 * centre;
      const ry = m.x * 15 * centre;
      el.style.zIndex = String(Math.round(z));
      el.style.transform = `translateY(${(sign * y).toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(-3deg)`;
    }

    const now2 = wrap(Math.round(progress.current), Math.max(count, 1));
    if (now2 !== active.current) {
      active.current = now2;
      cb.current.onActiveChange?.(now2);
    }
    const settled =
      !drag.current &&
      Math.abs(target.current - progress.current) < 0.0005 &&
      Math.abs(target.current - Math.round(target.current)) < 0.0005 &&
      Math.abs(m.tx - m.x) < 0.001 &&
      Math.abs(m.ty - m.y) < 0.001;
    return !settled;
  };

  const tick = () => {
    frame.current = 0;
    if (!visible.current) return;
    if (draw()) frame.current = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (!frame.current && visible.current) frame.current = requestAnimationFrame(tick);
  };
  const go = (delta: number) => {
    target.current = Math.round(target.current) + delta;
    lastInput.current = performance.now();
    kick();
  };

  useImperativeHandle(controls, () => ({
    go,
    to: (index: number) => {
      const cur = wrap(Math.round(target.current), count);
      let d = index - cur;
      if (d > count / 2) d -= count;
      if (d < -count / 2) d += count;
      go(d);
    },
  }));

  // Saiz kad ikut kotak.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const boxW = el.clientWidth;
      const boxH = el.clientHeight;
      let h = Math.round(boxH * 0.36);
      let w = Math.round(h * aspect);
      if (w > boxW * 0.82) {
        w = Math.round(boxW * 0.82);
        h = Math.round(w / aspect);
      }
      setSize({ w, h, boxH });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect]);

  // Hanya bergerak bila kelihatan; hormat "reduce motion".
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    const onMq = () => (reduced.current = mq.matches);
    mq.addEventListener("change", onMq);
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (e.isIntersecting) kick();
    });
    io.observe(el);
    return () => {
      mq.removeEventListener("change", onMq);
      io.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lukis semula bila saiz atau bilangan berubah.
  useEffect(() => {
    draw();
    kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, count]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (count < 2 && e.pointerType !== "mouse") return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, v: 0, t: performance.now() };
    lastInput.current = performance.now();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    if (e.pointerType === "mouse" && !reduced.current) {
      mouse.current.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      mouse.current.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      kick();
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId || count < 2) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6) (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    // Seret/leret ke atas (atau ke kiri) = seterusnya. Ikut arah yang lebih kuat.
    const step = (Math.abs(dy) >= Math.abs(dx) ? dy : dx) / (sizeRef.current.h + 30);
    target.current -= step;
    // Laju terakhir (kad per ms), untuk lontaran bila jari dilepas.
    const now = performance.now();
    d.v = d.v * 0.6 + (step / Math.max(now - d.t, 1)) * 0.4;
    d.t = now;
    lastInput.current = performance.now();
    kick();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    lastInput.current = performance.now();
    // Lontaran: leret laju terus bergerak sikit lagi (maksimum 2 kad).
    if (d && d.moved > 8 && performance.now() - d.t < 80) target.current -= Math.max(-2, Math.min(2, d.v * 60));
    kick();
    if (!d || d.moved > 8) return;
    // Ketuk: kad tengah = pilih, atas = sebelum, bawah = seterusnya.
    const r = box.current!.getBoundingClientRect();
    const off = e.clientY - (r.top + r.height / 2);
    if (Math.abs(off) <= sizeRef.current.h / 2) cb.current.onSelect?.(active.current);
    else if (count > 1) go(off > 0 ? 1 : -1);
  };
  const onLeave = () => {
    mouse.current.tx = 0;
    mouse.current.ty = 0;
    kick();
  };

  return (
    <div
      ref={box}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        } else if (e.key === "Enter") cb.current.onSelect?.(active.current);
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        kick();
      }}
      onPointerLeave={onLeave}
      style={{ touchAction: "none" }}
      className={`relative flex cursor-grab touch-none items-center justify-center overflow-hidden select-none active:cursor-grabbing ${className}`}
    >
      <div className="pointer-events-none relative flex size-full items-center justify-center" style={{ perspective: `${D}px` }}>
        <div className="absolute" style={{ width: size.w, height: size.h, transformStyle: "preserve-3d" }}>
          {Array.from({ length: count }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="absolute inset-0"
              style={{ transformStyle: "preserve-3d", visibility: "hidden" }}
            >
              {LAYERS.map((z, l) => {
                const front = l === LAYERS.length - 1;
                const back = l === 0;
                return (
                  <div
                    key={l}
                    className={`absolute inset-0 overflow-hidden rounded-[16px] border ${front || back ? "border-paper/15 bg-[#0f0d0b]" : "border-[#6b5a43] bg-[#6b5a43]"}`}
                    style={{
                      transform: `translateZ(${z}px)${back ? " rotateX(180deg)" : ""}`,
                      backfaceVisibility: front || back ? "hidden" : undefined,
                      boxShadow: front || back ? "inset 0 1px 1px rgba(255,255,255,0.15)" : undefined,
                    }}
                  >
                    {front ? renderFront(i) : back ? renderBack(i) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default FlipCardStack;
