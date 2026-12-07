"use client";

import dynamic from "next/dynamic";

const AccountPageClient = dynamic(() => import("@/components/storefront/account-page-client"), {
  ssr: false,
  loading: () => null,
});

export function AccountPageDynamic() {
  return <AccountPageClient />;
}
