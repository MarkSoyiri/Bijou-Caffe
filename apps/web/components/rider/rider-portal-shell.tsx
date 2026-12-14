"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, Package, History, User, Power, LogOut } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { StaffNotificationBell } from "@/components/notifications/staff-notification-bell";

type Me = { user: { fullName: string; email: string; phone?: string | null; role: string } };
type RiderProfile = {
  availability: string;
  approvalStatus: string;
  accountStatus: string;
  user?: { fullName?: string | null };
};

const NAV = [
  { href: "/rider/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rider/deliveries", label: "Deliveries", icon: Package },
  { href: "/rider/history", label: "History", icon: History },
  { href: "/rider/profile", label: "Profile", icon: User },
] as const;

function firstName(name?: string | null) {
  if (!name) return "Rider";
  const part = name.trim().split(/\s+/)[0];
  return part || "Rider";
}

export function RiderPortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { push } = useToast();
  const [me, setMe] = useState<Me["user"] | null>(null);
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [meRes, riderRes] = await Promise.all([
        apiFetch<Me>("/auth/me"),
        apiFetch<{ rider: RiderProfile }>("/rider/me"),
      ]);
      setMe(meRes.user);
      setRider(riderRes.rider);
    } catch {
      // AuthGuard handles auth failures; keep shell quiet.
    }
  }

  useEffect(() => {
    void load();
    const onFocus = () => { void load(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  useEffect(() => {
    const handler = () => { void load(); };
    window.addEventListener("rider:profile-refresh", handler as EventListener);
    return () => window.removeEventListener("rider:profile-refresh", handler as EventListener);
  }, []);

  const canGoOnline = rider?.approvalStatus === "APPROVED" && rider?.accountStatus === "ACTIVE";
  const isOnline = rider?.availability === "AVAILABLE";

  async function toggleAvailability() {
    if (!rider || !canGoOnline || busy) return;
    const next = isOnline ? "OFFLINE" : "AVAILABLE";
    setBusy(true);
    try {
      await apiFetch("/rider/availability", { method: "PATCH", body: JSON.stringify({ availability: next }) });
      setRider((r) => (r ? { ...r, availability: next } : r));
      push(next === "AVAILABLE" ? "You are now online" : "You are now offline", "success");
      window.dispatchEvent(new CustomEvent("rider:profile-refresh"));
    } catch (e: any) {
      push(e?.message || "Could not update availability", "error");
    } finally {
      setBusy(false);
    }
  }

  const greetingName = useMemo(() => firstName(rider?.user?.fullName || me?.fullName), [rider?.user?.fullName, me?.fullName]);

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-brand-black">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080808] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/rider/dashboard" className="shrink-0" aria-label="Bijou Rider dashboard">
              <Image src="/media/bjlogowhite.png" alt="Bijou" width={180} height={72} className="h-12 w-auto object-contain sm:h-14" priority />
            </Link>
            <div className="hidden h-7 w-px bg-white/10 sm:block" />
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7ACD5D]">Rider Portal</p>
              <p className="truncate text-sm text-white/60">Hi, <span className="text-white/90">{greetingName}</span></p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Rider navigation">
            {NAV.map((item) => {
              const active = pathname === item.href || (item.href !== "/rider/dashboard" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium transition-colors ${
                    active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/[0.05] hover:text-white"
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={15} strokeWidth={active ? 2.1 : 1.8} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="[&_button]:border-white/15 [&_button]:bg-white/[0.04] [&_button]:text-white [&_button:hover]:bg-white/[0.08]">
              <StaffNotificationBell scope="rider" href="/rider/notifications" />
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 lg:flex">
              <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-[#7ACD5D] shadow-[0_0_0_3px_rgba(122,205,93,0.14)]" : "bg-white/25"}`} />
              <span className="text-[11px] font-medium tracking-[0.02em] text-white/75">{isOnline ? "Online" : "Offline"}</span>
            </div>

            <button
              type="button"
              onClick={toggleAvailability}
              disabled={!canGoOnline || busy}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-semibold transition-all duration-200 ${
                isOnline
                  ? "bg-[#7ACD5D] text-[#0A1408] shadow-[0_8px_24px_-10px_rgba(122,205,93,0.7)] hover:bg-[#8AD96E]"
                  : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
              } disabled:cursor-not-allowed disabled:opacity-45`}
              aria-pressed={isOnline}
              aria-label={isOnline ? "Go offline" : "Go online"}
              title={!canGoOnline ? "Your account must be approved and active to go online" : isOnline ? "Go offline" : "Go online"}
            >
              <Power size={14} className={busy ? "animate-pulse" : ""} />
              <span className="hidden sm:inline">{busy ? "Updating..." : isOnline ? "Online" : "Go online"}</span>
              <span className="sm:hidden">{busy ? "..." : isOnline ? "On" : "Off"}</span>
            </button>
          </div>
        </div>

        {/* Mobile status strip */}
        <div className="border-t border-white/[0.06] px-4 py-2 md:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="truncate text-[11px] text-white/45">Delivery workspace</p>
            <div className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? "bg-[#7ACD5D]" : "bg-white/25"}`} />
              <span className="text-[11px] font-medium text-white/70">{isOnline ? "Accepting deliveries" : "Offline"}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] pt-5 sm:px-6 sm:pt-6 md:pb-10">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/92 backdrop-blur-xl md:hidden" aria-label="Rider navigation">
        <div className="mx-auto grid max-w-5xl grid-cols-4 gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {NAV.map((item) => {
            const active = pathname === item.href || (item.href !== "/rider/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition-colors ${
                  active ? "text-[#3F7A2D]" : "text-brand-black/45 hover:text-brand-black/75"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <span className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${active ? "bg-[#EDF7E8]" : ""}`}>
                  <Icon size={18} strokeWidth={active ? 2.1 : 1.8} />
                  {item.href === "/rider/deliveries" && !active ? <span className="sr-only">Deliveries</span> : null}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop side-ish secondary nav (simple top row below header) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 hidden md:block" aria-hidden="true" />
    </div>
  );
}
