import { Suspense } from "react";
import { StaffLoginClient } from "@/components/auth/staff-login-client";

export default function ManagerLoginPage() {
  return (
    <Suspense fallback={null}>
      <StaffLoginClient
        workspace="manager"
        title="Manager Sign In"
        subtitle="Secure access for BIJOU managers"
      />
    </Suspense>
  );
}
