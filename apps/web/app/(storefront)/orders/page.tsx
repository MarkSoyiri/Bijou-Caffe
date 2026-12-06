import type { Metadata } from "next";
import { OrdersPageClient } from "@/components/storefront/orders-page-client";

export const metadata: Metadata = {
  title: "Order History",
  description: "Your BIJOU order history.",
  robots: { index: false, follow: false },
};

export default function OrdersPage() {
  return <OrdersPageClient />;
}
