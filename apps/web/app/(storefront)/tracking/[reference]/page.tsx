import type { Metadata } from "next";
import { TrackingPageClient } from "@/components/storefront/tracking-page-client";

export const metadata: Metadata = {
  title: "Order Tracking",
  description: "Track your BIJOU order.",
  robots: { index: false, follow: false },
};

export default async function TrackingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <TrackingPageClient reference={reference} />;
}
