"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { LoadingState } from "@/components/ui/loading-state";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
  redirectTo: string;
}

export function AuthGuard({ children, allowedRoles, redirectTo }: AuthGuardProps) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ user: { role: string } }>("/auth/me")
      .then((data) => {
        if (!mounted) return;
        if (allowedRoles.includes(data.user.role)) setOk(true);
        else router.replace(redirectTo);
      })
      .catch(() => {
        if (!mounted) return;
        router.replace(redirectTo);
      });
    return () => { mounted = false; };
  }, [allowedRoles, redirectTo, router]);

  if (!ok) return <LoadingState message="Checking session..." />;
  return <>{children}</>;
}
