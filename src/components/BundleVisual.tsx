import Image from "next/image";
import type { ReactNode } from "react";
import type { Bundle } from "@/data/bundles";

// Visual placeholder: flat-lay siluet pakaian ikut senarai item dalam bundle.
// Kalau bundle ada `image`, gambar sebenar digunakan.

type Garment = "tee" | "shirt" | "jacket" | "trousers" | "shorts" | "cap" | "cloth" | "belt" | "button";

function garmentFor(name: string): Garment {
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

const shapes: Record<Garment, ReactNode> = {
  tee: <path d="M30 14 L42 9 Q50 18 58 9 L70 14 L90 30 L78 43 L69 36 L69 90 L31 90 L31 36 L22 43 L10 30 Z" />,
  shirt: <path d="M32 10 L44 6 L50 18 L56 6 L68 10 L92 72 L80 77 L69 42 L69 92 L31 92 L31 42 L20 77 L8 72 Z" />,
  jacket: (
    <>
      <path d="M32 10 L44 6 L50 18 L56 6 L68 10 L92 72 L80 77 L69 42 L69 92 L31 92 L31 42 L20 77 L8 72 Z" />
      <path d="M44 6 L50 52 L56 6" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
    </>
  ),
  trousers: <path d="M30 8 H70 L75 92 H54 L50 42 L46 92 H25 Z" />,
  shorts: <path d="M27 22 H73 L80 66 H55 L50 46 L45 66 H20 Z" />,
  cap: <path d="M24 70 L32 34 Q50 22 68 34 L76 70 Z" />,
  cloth: <path d="M20 18 H80 V82 H20 Z" />,
  belt: <path d="M8 44 H60 V56 H8 Z M60 36 H80 V64 H60 Z M65 41 H75 V59 H65 Z M80 47 H92 V53 H80 Z" fillRule="evenodd" />,
  button: <circle cx="50" cy="50" r="16" />,
};

export function BundleVisual({
  bundle,
  className = "",
  compact = false,
  animate = false,
}: {
  bundle: Bundle;
  className?: string;
  compact?: boolean;
  animate?: boolean;
}) {
  const [bg, tile, ink] = bundle.palette;
  const label = `${bundle.name}: ${bundle.items.map((i) => `${i.qty} ${i.name}`).join(", ")}`;

  if (bundle.image) {
    return (
      <div className={`relative aspect-[4/5] overflow-hidden ${className}`}>
        <Image src={bundle.image} alt={label} fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
      </div>
    );
  }

  const cols = bundle.items.length <= 4 ? 2 : 3;

  return (
    <div
      role="img"
      aria-label={label}
      className={`aspect-[4/5] overflow-hidden ${className}`}
      style={{ backgroundColor: bg }}
    >
      <div
        className={`grid h-full w-full ${compact ? "gap-1 p-1.5" : "gap-3 p-4 sm:p-5"}`}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: "1fr" }}
      >
        {bundle.items.map((item, i) => {
          const spanLast = cols === 2 && bundle.items.length % 2 === 1 && i === bundle.items.length - 1;
          return (
            <div
              key={item.name}
              className={`relative flex items-center justify-center ${animate ? "settle" : ""} ${spanLast ? "col-span-2" : ""}`}
              style={{
                backgroundColor: `${tile}66`,
                animationDelay: animate ? `${i * 120}ms` : undefined,
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" className="h-[78%] w-[78%]" fill={ink} fillOpacity={1 - i * 0.12}>
                {shapes[garmentFor(item.name)]}
              </svg>
              {!compact && item.qty > 1 && (
                <span className="absolute bottom-1.5 right-2 text-sm font-medium" style={{ color: ink }}>
                  ×{item.qty}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
