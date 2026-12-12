"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  WORKSPACE_META,
  dashboardForRole,
  friendlyAuthError,
  isStaffPortalRole,
  loginForRole,
  roleLabel,
  safeNextPath,
  workspaceForRole,
  type StaffWorkspace,
} from "@/lib/staff-auth";

type Props = {
  workspace: StaffWorkspace;
  title: string;
  subtitle: string;
  footer?: React.ReactNode;
};

const WORKSPACES: StaffWorkspace[] = ["admin", "manager", "kitchen", "rider"];

export function StaffLoginClient({ workspace, title, subtitle, footer }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [mismatch, setMismatch] = useState<{ role: string; target: string; login: string } | null>(null);

  const next = useMemo(() => safeNextPath(searchParams.get("next")), [searchParams]);
  const meta = WORKSPACE_META[workspace];

  useEffect(() => {
    let mounted = true;
    apiFetch<{ user: { role: string } }>("/auth/me")
      .then((data) => {
        if (!mounted) return;
        // Already signed in: send to the correct workspace/dashboard.
        const target = next && workspaceForRole(data.user.role) === workspace ? next : dashboardForRole(data.user.role);
        router.replace(target);
      })
      .catch(() => {
        if (!mounted) return;
        setChecking(false);
      });
    return () => { mounted = false; };
  }, [router, next, workspace]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMismatch(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: { role: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const role = data.user.role;
      const correctDashboard = dashboardForRole(role);
      const correctWorkspace = workspaceForRole(role);
      const correctLogin = loginForRole(role);

      if (role === "CUSTOMER") {
        setError("This account is a customer account. Please use customer sign-in.");
        setMismatch({ role, target: "/login", login: "/login" });
        return;
      }

      const isStaff = isStaffPortalRole(role);
      const wantsStaffWorkspace = workspace === "admin" || workspace === "manager" || workspace === "kitchen";
      const wantsRiderWorkspace = workspace === "rider";

      // Valid credentials: never strand the user on the wrong workspace.
      if ((wantsStaffWorkspace && isStaff) || (wantsRiderWorkspace && role === "RIDER")) {
        // If they signed in on a staff workspace page but are a different staff role,
        // send them to their own dashboard (no dead end). Kitchen staff should land on kitchen.
        push("Signed in", "success");
        const target = wantsStaffWorkspace ? (next && correctWorkspace === workspace ? next : correctDashboard) : (next || correctDashboard);
        router.replace(target);
        return;
      }

      // Authenticated, but wrong workspace (cross-portal mismatch).
      const label = roleLabel(role);
      setMismatch({ role, target: correctDashboard, login: correctLogin });
      setError(`You're trying to access the ${meta.label} workspace, but your account belongs to the ${label} team.`);
      // Auto-continue after a short moment so the message/action is visible.
      window.setTimeout(() => {
        window.location.assign(correctDashboard);
      }, 1600);
    } catch (err) {
      setError(err instanceof ApiClientError ? friendlyAuthError(err) : friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title={title} subtitle={subtitle}>
      {checking ? (
        <p className="text-sm text-brand-black/60">Checking your session...</p>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />

          {error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
              <p>{error}</p>
              {mismatch && mismatch.role !== "CUSTOMER" && (
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => window.location.assign(mismatch.target)}
                    className="inline-flex rounded-full bg-brand-black px-4 py-2 text-[12px] font-semibold text-white hover:bg-accent"
                  >
                    Continue to {roleLabel(mismatch.role)} login
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.assign(mismatch.login)}
                    className="inline-flex text-[12px] font-semibold text-brand-black/65 underline underline-offset-2 hover:text-brand-black"
                  >
                    Go to {roleLabel(mismatch.role)} login
                  </button>
                </div>
              )}
              {mismatch?.role === "CUSTOMER" && (
                <Link href="/login" className="mt-2 inline-flex font-semibold text-accent underline underline-offset-2">Go to customer sign-in</Link>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in..." : `Sign in to ${meta.label}`}</Button>

          {footer}

          <div className="rounded-xl border border-black/8 bg-[#FAFAF8] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-black/40">Trying to access another workspace?</p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 text-sm">
              {WORKSPACES.filter((w) => w !== workspace).map((w) => (
                <Link key={w} href={WORKSPACE_META[w].loginPath} className="font-semibold text-accent hover:text-accent-deep">
                  {WORKSPACE_META[w].label}
                </Link>
              ))}
              <Link href="/staff-login" className="font-semibold text-brand-black/60 hover:text-brand-black">All staff options</Link>
            </div>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
