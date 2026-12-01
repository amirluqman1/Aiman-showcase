"use client";

import { PremiumFeature } from "@/components/PremiumFeature";
import { useBundles } from "@/lib/bundles-store";

// Senarai penuh bundle premium di /showcase.
export function PremiumShowcaseList() {
  const { bundles } = useBundles();
  const list = bundles.filter((b) => b.tier === "premium" && !b.hidden);

  if (list.length === 0) {
    return <p className="mt-16 text-paper/70">Bundle premium akan datang.</p>;
  }

  return (
    <div className="mt-16 flex flex-col gap-20 lg:gap-28">
      {list.map((b, i) => (
        <PremiumFeature key={b.slug} bundle={b} reverse={i % 2 === 1} />
      ))}
    </div>
  );
}
