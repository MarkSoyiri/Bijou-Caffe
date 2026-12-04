import type { Metadata } from "next";
import { AccountPageClient } from "@/components/storefront/account-page-client";

export const metadata: Metadata = {
  title: "Account",
  description: "Your BIJOU account.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountPageClient />;
}
