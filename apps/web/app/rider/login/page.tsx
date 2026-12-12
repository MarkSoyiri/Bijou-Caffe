import { Suspense } from "react";
import Link from "next/link";
import { StaffLoginClient } from "@/components/auth/staff-login-client";

export default function RiderLoginPage() {
  return (
    <Suspense fallback={null}>
      <StaffLoginClient
        workspace="rider"
        title="Rider Sign In"
        subtitle="Secure access for BIJOU delivery riders"
        footer={<p className="text-sm text-brand-black/60">New rider? <Link href="/rider/register" className="text-accent font-semibold">Register</Link></p>}
      />
    </Suspense>
  );
}
