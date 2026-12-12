import { Suspense } from "react";
import { StaffLoginClient } from "@/components/auth/staff-login-client";

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <StaffLoginClient
        workspace="admin"
        title="Administrator Sign In"
        subtitle="Secure access for BIJOU operations staff"
      />
    </Suspense>
  );
}
