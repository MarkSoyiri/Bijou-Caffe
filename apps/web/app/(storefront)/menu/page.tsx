import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuPageClient } from "@/components/storefront/menu-page-client";
import { LoadingState } from "@/components/ui/loading-state";

export const metadata: Metadata = {
  title: "Menu",
  description: "Explore the BIJOU menu — tacos, fried rice, jollof, burgers, chicken, local meals, pastries, snacks, and drinks.",
  alternates: { canonical: "/menu" },
  openGraph: { title: "Menu | BIJOU", description: "Explore the BIJOU menu and order your favourites.", type: "website" },
};

export default function MenuPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading menu..." />}>
      <MenuPageClient />
    </Suspense>
  );
}
