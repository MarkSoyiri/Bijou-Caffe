import type { Metadata } from "next";
import dynamic from "next/dynamic";

export const dynamic = "force-dynamic";

const AccountPageClient = dynamic(() => import("@/components/storefront/account-page-client"), {
  ssr: false,
  loading: () => null,
});

export const metadata: Metadata = {
  title: "Account",
  description: "Your BIJOU account.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountPageClient />;
}
