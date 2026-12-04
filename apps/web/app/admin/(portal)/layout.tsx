import { AuthGuard } from "@/components/auth/auth-guard";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={["ADMIN", "MANAGER", "KITCHEN_STAFF"]} redirectTo="/admin/login">
      <AdminShell>{children}</AdminShell>
    </AuthGuard>
  );
}