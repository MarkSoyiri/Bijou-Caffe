"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bike, LogOut, Mail, Phone, Shield, UserCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ListSkeleton } from "@/components/rider/rider-ui";
import { PushSettingsCard } from "@/components/notifications/push-settings-card";

type RiderProfile = {
  availability: string;
  approvalStatus: string;
  accountStatus: string;
  vehicleType?: string | null;
  vehicleRegistration?: string | null;
  profilePhoto?: string | null;
  user?: { fullName?: string | null; email?: string | null; phone?: string | null } | null;
};

export default function RiderProfilePage() {
  const router = useRouter();
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const d = await apiFetch<{ rider: RiderProfile }>("/rider/me");
      setRider(d.rider);
    } catch (e: any) {
      setError(e?.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" }).catch(() => null);
      router.push("/rider/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">Profile</p>
          <h1 className="mt-1 font-display text-4xl tracking-[0.01em] text-brand-black">Your profile</h1>
        </div>
        <ListSkeleton rows={2} />
      </div>
    );
  }

  if (error || !rider) {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">Profile</p>
          <h1 className="mt-1 font-display text-4xl tracking-[0.01em] text-brand-black">Your profile</h1>
        </div>
        <div className="rounded-3xl border border-red-100 bg-red-50/60 p-6">
          <p className="font-display text-2xl text-brand-black">Could not load profile</p>
          <p className="mt-2 text-sm text-brand-black/60">{error || "Profile not found."}</p>
          <button onClick={() => void load()} className="mt-4 inline-flex items-center rounded-full bg-brand-black px-5 py-2.5 text-sm font-semibold text-white">Try again</button>
        </div>
      </div>
    );
  }

  const user = rider.user;
  const initials = (user?.fullName || "R")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "R";

  const approvalTone = rider.approvalStatus === "APPROVED" ? "text-[#3F7A2D]" : rider.approvalStatus === "PENDING" ? "text-amber-700" : "text-red-700";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">Profile</p>
        <h1 className="mt-1 font-display text-4xl tracking-[0.01em] text-brand-black">Your profile</h1>
        <p className="mt-2 text-sm text-brand-black/55">Your rider details and account status.</p>
      </div>

      <section className="overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(8,8,8,0.03)]">
        <div className="bg-[#0D0D0D] px-5 py-5 text-white sm:px-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lg font-semibold text-white ring-1 ring-white/10">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-3xl leading-none tracking-[0.01em] text-white">{user?.fullName || "Rider"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${rider.availability === "AVAILABLE" ? "bg-[#7ACD5D]/15 text-[#BFE7AE] ring-1 ring-[#7ACD5D]/25" : "bg-white/8 text-white/70 ring-1 ring-white/10"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${rider.availability === "AVAILABLE" ? "bg-[#7ACD5D]" : "bg-white/30"}`} />
                  {rider.availability === "AVAILABLE" ? "Online" : "Offline"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70 ring-1 ring-white/10">
                  {rider.approvalStatus?.toLowerCase() || "unknown"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="divide-y divide-black/[0.06]">
          <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]"><UserCircle2 size={17} /></div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Full name</p>
              <p className="mt-1 text-sm font-medium text-brand-black">{user?.fullName || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]"><Mail size={17} /></div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Email</p>
              <p className="mt-1 break-all text-sm text-brand-black/80">{user?.email || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]"><Phone size={17} /></div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Phone</p>
              {user?.phone ? (
                <a href={`tel:${user.phone}`} className="mt-1 inline-block text-sm font-medium text-[#4D8A39] hover:underline">{user.phone}</a>
              ) : (
                <p className="mt-1 text-sm text-brand-black/45">—</p>
              )}
            </div>
          </div>
          <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]"><Bike size={17} /></div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Vehicle</p>
              <p className="mt-1 text-sm text-brand-black/80">
                {rider.vehicleType || "Not set"}
                {rider.vehicleRegistration ? <span className="text-brand-black/45"> • {rider.vehicleRegistration}</span> : null}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]"><BadgeCheck size={17} /></div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Account status</p>
              <p className="mt-1 text-sm text-brand-black/80">
                Approval: <span className={`font-medium ${approvalTone}`}>{rider.approvalStatus || "—"}</span>
                <span className="text-brand-black/30"> · </span>
                Account: <span className="font-medium text-brand-black/75">{rider.accountStatus || "—"}</span>
              </p>
              <p className="mt-1 text-sm text-brand-black/55">
                Availability: <span className="font-medium text-brand-black/75">{rider.availability === "AVAILABLE" ? "Online" : "Offline"}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <PushSettingsCard compact />

      <section className="rounded-2xl border border-black/[0.07] bg-white p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F7F5] text-brand-black/60"><Shield size={17} /></div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-black">Account access</p>
            <p className="mt-1 text-[13px] leading-6 text-brand-black/55">Sign out of the rider portal on this device when you’re done.</p>
          </div>
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </section>

      {confirmLogout && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Sign out" onClick={() => { if (!loggingOut) setConfirmLogout(false); }}>
          <div className="w-full max-w-md rounded-[1.5rem] bg-white p-5 shadow-[0_24px_80px_-24px_rgba(8,8,8,0.45)]" onClick={(e) => e.stopPropagation()}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-black/40">Sign out</p>
            <h2 className="mt-2 font-display text-3xl text-brand-black">Leave this account?</h2>
            <p className="mt-2 text-[13px] leading-6 text-brand-black/60">You’ll need to sign in again to access deliveries and your rider profile.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setConfirmLogout(false)} disabled={loggingOut} className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-black/10 px-4 py-3 text-sm font-semibold text-brand-black transition hover:bg-black/[0.02] disabled:opacity-60">
                Cancel
              </button>
              <button type="button" onClick={() => void logout()} disabled={loggingOut} className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60">
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
