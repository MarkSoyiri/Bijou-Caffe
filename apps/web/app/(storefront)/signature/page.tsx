import type { Metadata } from "next";
import { SignaturePageClient } from "@/components/storefront/signature-page-client";

export const metadata: Metadata = {
  title: "Signature | BIJOU",
  description: "Discover the BIJOU experience — signature dishes, weekly events, and special moments.",
};

export default function SignaturePage() {
  return <SignaturePageClient />;
}
