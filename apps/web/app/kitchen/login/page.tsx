import { Suspense } from "react";
import { StaffLoginClient } from "@/components/auth/staff-login-client";

export default function KitchenLoginPage() {
  return (
    <Suspense fallback={null}>
      <StaffLoginClient
        workspace="kitchen"
        title="Kitchen Staff Sign In"
        subtitle="Secure access for the BIJOU kitchen team"
      />
    </Suspense>
  );
}
