import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutVerifyClient } from "@/components/storefront/checkout-verify-client";

export const metadata: Metadata = {
  title: "Payment Verification",
  description: "Verify your BIJOU payment.",
  robots: { index: false, follow: false },
};

export default function CheckoutVerifyPage() {
  return (
    <Suspense fallback={<div className="container-bijou py-16 text-sm text-espresso/60">Verifying payment...</div>}>
      <CheckoutVerifyClient />
    </Suspense>
  );
}
