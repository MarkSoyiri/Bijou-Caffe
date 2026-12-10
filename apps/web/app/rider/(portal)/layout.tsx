import { AuthGuard } from "@/components/auth/auth-guard";
import { RiderPortalShell } from "@/components/rider/rider-portal-shell";

export default function RiderPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={["RIDER"]} redirectTo="/rider/login">
      <RiderPortalShell>{children}</RiderPortalShell>
    </AuthGuard>
  );
}
