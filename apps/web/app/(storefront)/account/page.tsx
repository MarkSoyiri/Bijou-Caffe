import type { Metadata } from "next";
import { AccountPageDynamic } from "@/components/storefront/account-page-dynamic";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account",
  description: "Your BIJOU account.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountPageDynamic />;
}
