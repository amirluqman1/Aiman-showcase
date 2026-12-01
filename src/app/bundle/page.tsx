import { Suspense } from "react";
import type { Metadata } from "next";
import { BundleDetail } from "@/components/BundleDetail";

export const metadata: Metadata = {
  title: "Bundle",
  description: "Butiran bundle baju: senarai item, harga dan order melalui WhatsApp.",
};

export default function BundlePage() {
  // useSearchParams (dalam BundleDetail) perlukan Suspense untuk export statik.
  return (
    <Suspense fallback={<div className="px-5 pb-24 pt-32 lg:px-[4vw]">Memuatkan...</div>}>
      <BundleDetail />
    </Suspense>
  );
}
