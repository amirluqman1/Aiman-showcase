import { useId, type CSSProperties } from "react";

// Siluet pakaian (placeholder) untuk bundle yang belum ada gambar sebenar.
// Data laluan (path) dikongsi: dipakai oleh komponen SVG di bawah dan oleh penjana flat-lay (src/lib/flatlay.ts).

export type GarmentKind = "tee" | "shirt" | "jacket" | "trousers" | "shorts" | "cap" | "cloth" | "belt" | "button";

export function garmentFor(name: string): GarmentKind {
  const n = name.toLowerCase();
  if (n.includes("seluar pendek")) return "shorts";
  if (n.includes("seluar")) return "trousers";
  if (n.includes("blazer")) return "jacket";
  if (n.includes("baju melayu") || n.includes("kemeja")) return "shirt";
  if (n.includes("songkok")) return "cap";
  if (n.includes("samping") || n.includes("kain")) return "cloth";
  if (n.includes("tali pinggang")) return "belt";
  if (n.includes("butang")) return "button";
  return "tee";
}

const SHIRT = "M32 10 L44 6 L50 18 L56 6 L68 10 L92 72 L80 77 L69 42 L69 92 L31 92 L31 42 L20 77 L8 72 Z";

export const GARMENT_D: Record<GarmentKind, string> = {
  tee: "M30 14 L42 9 Q50 18 58 9 L70 14 L90 30 L78 43 L69 36 L69 90 L31 90 L31 36 L22 43 L10 30 Z",
  shirt: SHIRT,
  jacket: SHIRT,
  trousers: "M30 8 H70 L75 92 H54 L50 42 L46 92 H25 Z",
  shorts: "M27 22 H73 L80 66 H55 L50 46 L45 66 H20 Z",
  cap: "M24 70 L32 34 Q50 22 68 34 L76 70 Z",
  cloth: "M20 18 H80 V82 H20 Z",
  belt: "M8 44 H60 V56 H8 Z M60 36 H80 V64 H60 Z M65 41 H75 V59 H65 Z M80 47 H92 V53 H80 Z",
  button: "M34 50 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0",
};

const LAPEL = "M44 6 L50 52 L56 6";

/** Penanda SVG (string) untuk satu garment dalam kotak 100x100. Dipakai untuk bina flat-lay data-URI. */
export function garmentMarkup(kind: GarmentKind): string {
  const rule = kind === "belt" ? ' fill-rule="evenodd"' : "";
  const lapel =
    kind === "jacket" ? `<path d="${LAPEL}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>` : "";
  return `<path d="${GARMENT_D[kind]}"${rule}/>${lapel}`;
}

export function GarmentSvg({
  kind,
  fill,
  fillOpacity = 1,
  className,
  style,
}: {
  kind: GarmentKind;
  fill: string;
  fillOpacity?: number;
  className?: string;
  style?: CSSProperties;
}) {
  // Gradien halus (cerah di kiri atas, gelap di kanan bawah) supaya siluet tak nampak rata.
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} style={style}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={fill} stopOpacity={fillOpacity} />
          <stop offset="1" stopColor={fill} stopOpacity={fillOpacity * 0.5} />
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`}>
        <path d={GARMENT_D[kind]} fillRule={kind === "belt" ? "evenodd" : undefined} />
        {kind === "jacket" && (
          <path d={LAPEL} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
        )}
      </g>
    </svg>
  );
}
