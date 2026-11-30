import { garmentFor, garmentMarkup } from "@/components/garments";
import { heroWorld, type Bundle } from "@/data/bundles";

// Jana gambar flat-lay (SVG, latar lutsinar, nisbah 16:9) untuk satu bundle.
// Dipakai sebagai gambar sementara selagi foto sebenar tiada. Ganti dengan `photos` dalam bundles.ts.

const W = 1600;
const H = 900;

export type FlatLay = {
  /** data-URI SVG, boleh terus jadi `src` imej atau `mask-image`. */
  src: string;
  /** Pusat setiap item sebagai pecahan imej (0-1), untuk fokus zoom dalam galeri. */
  centers: [number, number][];
};

export function flatLay(bundle: Bundle): FlatLay {
  const accent = heroWorld(bundle).accent;
  const n = bundle.items.length;
  const size = n <= 3 ? 520 : n === 4 ? 440 : 340;
  const step = n <= 1 ? 0 : n <= 3 ? 0.3 : 0.76 / (n - 1);

  const centers: [number, number][] = [];
  const groups = bundle.items
    .map((item, i) => {
      const fx = 0.5 + (i - (n - 1) / 2) * step;
      const fy = 0.5 + (i % 2 === 0 ? -0.05 : 0.06);
      centers.push([fx, fy]);
      const rotate = ((i * 37) % 24) - 12;
      const scale = size / 100;
      return (
        `<g opacity="${(1 - i * 0.06).toFixed(2)}" transform="translate(${Math.round(fx * W)} ${Math.round(fy * H)}) ` +
        `rotate(${rotate}) scale(${scale}) translate(-50 -50)" fill="url(#g)">${garmentMarkup(garmentFor(item.name))}</g>`
      );
    })
    .join("");

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity=".55"/>` +
    `</linearGradient></defs>${groups}</svg>`;

  return { src: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, centers };
}
