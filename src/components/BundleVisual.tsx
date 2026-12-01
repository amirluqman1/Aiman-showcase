import Image from "next/image";
import { GarmentSvg, garmentFor } from "@/components/garments";
import { themePalette, type Bundle } from "@/data/bundles";
import { asset } from "@/lib/site";

// Visual bundle: guna gambar sebenar (`photos.main`) kalau ada,
// kalau tak ada guna flat-lay siluet ikut senarai item.

export function BundleVisual({
  bundle,
  className = "",
  compact = false,
}: {
  bundle: Bundle;
  className?: string;
  compact?: boolean;
}) {
  const [bg, tile, ink] = themePalette(bundle);
  const label = `${bundle.name}: ${bundle.items.map((i) => `${i.qty} ${i.name}`).join(", ")}`;

  if (bundle.photos?.main) {
    return (
      <div className={`relative aspect-[4/5] overflow-hidden ${className}`} style={{ backgroundColor: bg }}>
        <Image
          src={asset(bundle.photos.main)}
          alt={label}
          fill
          unoptimized
          sizes="(min-width: 1024px) 480px, 100vw"
          className="object-contain"
        />
      </div>
    );
  }

  const cols = bundle.items.length <= 4 ? 2 : 3;

  return (
    <div role="img" aria-label={label} className={`aspect-[4/5] overflow-hidden ${className}`} style={{ backgroundColor: bg }}>
      <div
        className={`grid h-full w-full ${compact ? "gap-1 p-1.5" : "gap-3 p-4 sm:p-5"}`}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: "1fr" }}
      >
        {bundle.items.map((item, i) => {
          const spanLast = cols === 2 && bundle.items.length % 2 === 1 && i === bundle.items.length - 1;
          return (
            <div
              key={item.name}
              className={`relative flex items-center justify-center ${spanLast ? "col-span-2" : ""}`}
              style={{ backgroundColor: `${tile}66` }}
            >
              <GarmentSvg
                kind={garmentFor(item.name)}
                fill={ink}
                fillOpacity={1 - i * 0.12}
                className="h-[78%] w-[78%]"
              />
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
