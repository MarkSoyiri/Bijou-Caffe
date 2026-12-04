import type { Metadata } from "next";
import { CheckoutPageClient } from "@/components/storefront/checkout-page-client";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your BIJOU order.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutPageClient />;
}
