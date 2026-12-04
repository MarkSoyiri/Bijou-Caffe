import type { Metadata } from "next";
import { CartPageClient } from "@/components/storefront/cart-page-client";

export const metadata: Metadata = {
  title: "Your Bag",
  description: "Review your BIJOU bag before checkout.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartPageClient />;
}
