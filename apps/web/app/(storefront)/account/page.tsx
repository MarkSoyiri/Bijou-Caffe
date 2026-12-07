import type { Metadata } from "next";
import nextDynamic from "next/dynamic";

export const dynamic = "force-dynamic";

const AccountPageClient = nextDynamic(() => import("@/components/storefront/account-page-client"), {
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
