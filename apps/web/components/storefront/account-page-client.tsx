"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Clock3,
  Headphones,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { disablePushNotifications, enablePushNotifications, getPushStatus, isPushSupported } from "@/lib/push";
import type { Order } from "@bijou/shared";

type Prefs = { promotionalEmail: boolean; promotionalSms: boolean; transactionalEmail: boolean; transactionalInApp: boolean };

interface UserAccount {
  fullName: string;
  email: string | null;
  phone?: string | null;
  role: string;
}

function isCancelled(order: Order) {
  const s = order.orderStatus.toUpperCase();
  return s.includes("CANCEL") || s.includes("FAIL");
}
function isCompleted(order: Order) {
  const s = order.orderStatus.toUpperCase();
  return s === "DELIVERED" || s === "COMPLETED" || s === "CUSTOMER_COLLECTED" || s.includes("COLLECTED");
}
function isActiveOrder(order: Order) {
  return !isCancelled(order) && !isCompleted(order);
}

function Skeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      <div className="h-4 w-20 animate-pulse rounded-full bg-cream" />
      <div className="mt-3 h-9 w-40 animate-pulse rounded-full bg-cream" />
      <div className="mt-6 rounded-[1.5rem] border border-line bg-paper p-5">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 animate-pulse rounded-full bg-cream" />
          <div className="space-y-2">
            <div className="h-5 w-36 animate-pulse rounded-full bg-cream" />
            <div className="h-3 w-44 animate-pulse rounded-full bg-cream" />
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-cream" />)}
      </div>
      <div className="mt-4 h-52 animate-pulse rounded-[1.5rem] bg-cream" />
    </div>
  );
}

function Row({
  href,
  icon: Icon,
  label,
  hint,
  onClick,
  tone = "default",
  iconClassName,
}: {
  href?: string;
  icon: typeof Package;
  label: string;
  hint?: string;
  onClick?: () => void;
  tone?: "default" | "danger";
  iconClassName?: string;
}) {
  const className = `flex w-full items-center gap-3 px-4 py-3.5 text-left transition active:bg-black/[0.04] [touch-action:manipulation]`;
  const content = (
    <>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone === "danger" ? "bg-red-50 text-red-600" : iconClassName || "bg-cream text-forest"}`}>
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[14px] font-medium ${tone === "danger" ? "text-red-700" : "text-ink"}`}>{label}</span>
        {hint && <span className="block text-[11px] leading-5 text-espresso/45">{hint}</span>}
      </span>
      <ChevronRight size={16} className={`shrink-0 ${tone === "danger" ? "text-red-300" : "text-espresso/30"}`} />
    </>
  );
  if (href) return <Link href={href} className={className}>{content}</Link>;
  return <button type="button" onClick={onClick} className={className}>{content}</button>;
}

export default function AccountPageClient() {
  const router = useRouter();
  const qc = useQueryClient();
  const [user, setUser] = useState<UserAccount | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pushStatus, setPushStatus] = useState<"idle" | "enabling" | "disabling" | "enabled" | "unsupported" | "denied" | "error">("idle");
  const [pushConfigured, setPushConfigured] = useState<boolean | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ user: UserAccount }>("/auth/me")
      .then(async (data) => {
        if (!mounted) return;
        setUser(data.user);
        setProfileName(data.user.fullName || "");
        setProfileEmail(data.user.email || "");
        const myOrders = await apiFetch<{ orders: Order[] }>("/orders/my").catch(() => ({ orders: [] }));
        if (mounted) setOrders(myOrders.orders || []);
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
          setAuthChecked(true);
        }
      });
    return () => { mounted = false; };
  }, []);

  const { data: prefsData } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => apiFetch<{ preferences: Prefs }>("/notifications/preferences"),
    enabled: Boolean(user),
    retry: false,
  });
  const savePrefs = useMutation({
    mutationFn: (body: Partial<Pick<Prefs, "promotionalEmail" | "promotionalSms">>) =>
      apiFetch<{ preferences: Prefs }>("/notifications/preferences", { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notification-preferences"] });
    },
  });

  const activeOrder = useMemo(() => {
    return [...orders]
      .filter(isActiveOrder)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] || null;
  }, [orders]);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" }).catch(() => null);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      if (!isPushSupported()) { if (!cancelled) setPushStatus("unsupported"); return; }
      if (Notification.permission === "denied") { if (!cancelled) setPushStatus("denied"); return; }
      try {
        const status = await getPushStatus();
        if (cancelled) return;
        setPushConfigured(status.configured);
        setPushStatus(status.subscribed && Notification.permission === "granted" ? "enabled" : "idle");
      } catch {
        if (!cancelled) setPushStatus(Notification.permission === "granted" ? "idle" : "idle");
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  async function enableClosedAppNotifications() {
    if (typeof window === "undefined") return;
    if (!isPushSupported()) { setPushStatus("unsupported"); return; }
    setPushStatus("enabling");
    try {
      await enablePushNotifications();
      setPushStatus("enabled");
    } catch (e: any) {
      if (typeof Notification !== "undefined" && Notification.permission === "denied") setPushStatus("denied");
      else setPushStatus("error");
      console.error(e);
    }
  }

  async function disableClosedAppNotifications() {
    setPushStatus("disabling");
    try {
      await disablePushNotifications();
      setPushStatus("idle");
    } catch {
      setPushStatus("error");
    }
  }

  async function saveProfile() {
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const data = await apiFetch<{ user: UserAccount }>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ fullName: profileName.trim(), email: profileEmail.trim() || null }),
      });
      setUser(data.user);
      setProfileName(data.user.fullName || "");
      setProfileEmail(data.user.email || "");
      setEditingProfile(false);
      setProfileMsg("Profile updated.");
    } catch (e: any) {
      setProfileMsg(e?.message || "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  if (loading) return <Skeleton />;

  if (authChecked && !user) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
        <div className="pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">BIJOU</p>
          <h1 className="mt-2 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.8rem]">Account</h1>
          <p className="mt-1.5 text-[13px] leading-6 text-espresso/60">Sign in to manage your orders and details.</p>
        </div>

        <div className="rounded-[1.5rem] border border-line bg-paper p-6 shadow-soft">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-forest">
            <UserRound size={24} />
          </div>
          <h2 className="mt-4 font-display text-3xl text-ink">Welcome to Bijou</h2>
          <p className="mt-2 max-w-sm text-[13px] leading-6 text-espresso/60">
            Create an account or sign in to track orders, view order history, and check out faster.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep active:scale-[0.98] [touch-action:manipulation]">
              <LogIn size={16} /> Sign in
            </Link>
            <Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-cream/50 active:scale-[0.98] [touch-action:manipulation]">
              <UserPlus size={16} /> Create account
            </Link>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-[1.25rem] border border-line bg-paper">
          <div className="bg-ink px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Explore</p>
          </div>
          <div className="divide-y divide-line/40 border-t border-line/40">
            <Row href="/menu" icon={ShoppingBag} label="Browse menu" hint="Order your favourites" iconClassName="bg-[#eef5ea] text-forest" />
            <Row href="/contact" icon={Headphones} label="Contact Bijou" hint="Get help or ask a question" iconClassName="bg-[#f3e6cf] text-[#8a6430]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const displayName = (user.fullName && user.fullName !== "Customer") ? user.fullName : "";
  const firstName = displayName ? (displayName.split(" ")[0] || "there") : "there";
  const initials = displayName ? displayName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "B" : "B";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      <div className="pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">BIJOU</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.8rem]">Account</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-espresso/60">Hi {firstName}, manage your profile and orders.</p>
      </div>

      <section className="rounded-[1.5rem] border border-[#dbe7d3] bg-[#f7faf4] p-5 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink font-display text-2xl text-cream-light shadow-[0_8px_18px_rgba(8,8,8,0.28)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[2rem] leading-none text-ink">{user.fullName || "Customer"}</p>
            <p className="mt-2 truncate text-[13px] text-espresso/60">{user.email || "Add an email address (optional)"}</p>
            {user.phone ? <p className="mt-0.5 text-[12px] text-espresso/45">{user.phone} <span className="text-[#6a8d5a]">(verified)</span></p> : <p className="mt-0.5 text-[12px] text-espresso/45">No phone number yet</p>}
          </div>
        </div>
      </section>

      <section className="mt-4 overflow-hidden rounded-[1.25rem] border border-line bg-paper">
        <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Profile details</p>
          {!editingProfile && (
            <button type="button" onClick={() => { setEditingProfile(true); setProfileMsg(null); setProfileName(user.fullName || ""); setProfileEmail(user.email || ""); }} className="text-[11px] font-semibold text-cream-light/80 hover:text-cream-light">Edit</button>
          )}
        </div>
        <div className="space-y-3 p-4">
          {!editingProfile ? (
            <>
              <div><p className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Full name</p><p className="mt-1 text-sm text-ink">{user.fullName || "Not set"}</p></div>
              <div><p className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Email (optional)</p><p className="mt-1 text-sm text-ink">{user.email || "Not set"}</p></div>
              <div><p className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Phone number</p><p className="mt-1 text-sm text-ink">{user.phone || "Not set"}{user.phone ? <span className="ml-2 text-[11px] text-[#6a8d5a]">Verified</span> : null}</p></div>
              {profileMsg && <p className="text-[12px] text-[#6a8d5a]">{profileMsg}</p>}
            </>
          ) : (
            <>
              <label className="block"><span className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Full name</span><input value={profileName} onChange={(e) => setProfileName(e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-[#7ACD5D]" placeholder="Your name" /></label>
              <label className="block"><span className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Email (optional)</span><input value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} type="email" className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-[#7ACD5D]" placeholder="you@example.com" /></label>
              <div><p className="text-[11px] uppercase tracking-[0.12em] text-espresso/45">Phone number</p><p className="mt-1 text-sm text-ink">{user.phone || "Not set"}{user.phone ? <span className="ml-2 text-[11px] text-[#6a8d5a]">Verified</span> : null}</p></div>
              {profileMsg && <p className="text-[12px] text-red-700">{profileMsg}</p>}
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => void saveProfile()} disabled={savingProfile} className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream-light disabled:opacity-50">{savingProfile ? "Saving..." : "Save"}</button>
                <button type="button" onClick={() => { setEditingProfile(false); setProfileMsg(null); setProfileName(user.fullName || ""); setProfileEmail(user.email || ""); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink">Cancel</button>
              </div>
            </>
          )}
        </div>
      </section>

      <div className="mt-4 space-y-4">
        <section className="overflow-hidden rounded-[1.25rem] border border-[#e2e4dc] bg-gradient-to-br from-[#fcfcfa] to-[#eef0e8]">
          <div className="bg-ink px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">My Activity</p>
          </div>
          <div className="divide-y divide-[#e2e4dc]/80 border-t border-[#e2e4dc]/80">
            <Row href="/orders" icon={Package} label="My Orders" hint="View order history and details" iconClassName="bg-[#eef5ea] text-forest" />
            {activeOrder && (
              <Row href={`/tracking/${encodeURIComponent(activeOrder.reference)}`} icon={Clock3} label="Track active order" hint={activeOrder.reference} iconClassName="bg-amber-50 text-amber-700" />
            )}
            <Row href="/cart" icon={ShoppingBag} label="My Bag" hint="Review items before checkout" iconClassName="bg-[#f8f1e6] text-[#8a6430]" />
            {user.role !== "CUSTOMER" && (
              <Row
                href="/admin/dashboard"
                icon={LayoutDashboard}
                label="Admin dashboard"
                hint="Open the admin portal"
                iconClassName="bg-[#e8eef5] text-[#2f4f6f]"
              />
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.25rem] border border-[#e2e4dc] bg-gradient-to-br from-[#fcfcfa] to-[#eef0e8]">
          <div className="bg-ink px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Support</p>
          </div>
          <div className="divide-y divide-[#e2e4dc]/80 border-t border-[#e2e4dc]/80">
            <Row href="/contact" icon={Headphones} label="Contact Bijou" hint="Help, questions, or feedback" iconClassName="bg-[#f3e6cf] text-[#8a6430]" />
            <Row href="https://maps.app.goo.gl/E2VeWS9o6UtzveKx6" icon={MapPin} label="Visit Bijou" hint="Get directions to the cafe" iconClassName="bg-[#f7e4df] text-[#b0523f]" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.25rem] border border-[#e2e4dc] bg-gradient-to-br from-[#fcfcfa] to-[#eef0e8]">
          <div className="bg-ink px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Notifications</p>
          </div>
          <div className="divide-y divide-[#e2e4dc]/80 border-t border-[#e2e4dc]/80 px-4 py-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-forest"><Bell size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-ink">Notification preferences</p>
                <p className="mt-1 text-[12px] leading-6 text-espresso/60">
                  Order, payment, delivery, and account security messages are always enabled.
                </p>
                <div className="mt-4 space-y-3 text-[13px] text-ink">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(prefsData?.preferences.promotionalEmail)}
                      onChange={(e) => savePrefs.mutate({ promotionalEmail: e.target.checked })}
                      disabled={savePrefs.isPending || !prefsData}
                      className="h-4 w-4 rounded border-line"
                    />
                    Promotional emails
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(prefsData?.preferences.promotionalSms)}
                      onChange={(e) => savePrefs.mutate({ promotionalSms: e.target.checked })}
                      disabled={savePrefs.isPending || !prefsData}
                      className="h-4 w-4 rounded border-line"
                    />
                    Promotional SMS
                  </label>
                </div>
                <div className="mt-5 rounded-xl border border-[#dbe7d3] bg-[#f7faf4] px-4 py-4">
                  <p className="text-[13px] font-semibold text-ink">Order updates when app is closed</p>
                  <p className="mt-1 text-[12px] leading-6 text-espresso/60">
                    Enable browser notifications so you can receive order updates even when this app is closed.
                  </p>
                  {pushStatus === "enabled" ? (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <p className="text-[12px] font-medium text-forest">Push notifications are enabled on this device.</p>
                      <button type="button" onClick={() => void disableClosedAppNotifications()} className="inline-flex items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-[12px] font-semibold text-ink hover:bg-cream disabled:opacity-60">
                        Disable
                      </button>
                    </div>
                  ) : pushStatus === "denied" || (typeof window !== "undefined" && "Notification" in window && Notification.permission === "denied") ? (
                    <p className="mt-3 text-[12px] text-red-700">Notifications are blocked in your browser settings. Please allow notifications for this site, then try again.</p>
                  ) : pushStatus === "unsupported" ? (
                    <p className="mt-3 text-[12px] text-espresso/60">This browser does not support push notifications.</p>
                  ) : pushConfigured === false ? (
                    <p className="mt-3 text-[12px] text-espresso/60">Push notifications are not configured on the server yet.</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void enableClosedAppNotifications()}
                      disabled={pushStatus === "enabling" || pushStatus === "disabling"}
                      className="mt-3 inline-flex items-center justify-center rounded-full bg-forest px-4 py-2 text-[12px] font-semibold text-cream-light transition hover:bg-forest-deep disabled:opacity-60"
                    >
                      {pushStatus === "enabling" ? "Enabling..." : "Enable closed-app notifications"}
                    </button>
                  )}
                  {pushStatus === "error" && (
                    <p className="mt-2 text-[12px] text-red-700">Could not update notification settings. Please try again.</p>
                  )}
                </div>
                <Link href="/notifications" className="mt-4 inline-block text-[12px] font-semibold text-accent hover:underline">
                  View all notifications
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.25rem] border border-[#e2e4dc] bg-gradient-to-br from-[#fcfcfa] to-[#eef0e8]">
          <div className="bg-ink px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Account</p>
          </div>
          <div className="divide-y divide-[#e2e4dc]/80 border-t border-[#e2e4dc]/80">
            <div className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-forest"><Mail size={17} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">Email</span>
                <span className="block truncate text-[11px] leading-5 text-espresso/45">{user.email}</span>
              </span>
            </div>
            {user.phone && (
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-forest"><Phone size={17} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-ink">Phone</span>
                  <span className="block truncate text-[11px] leading-5 text-espresso/45">{user.phone}</span>
                </span>
              </div>
            )}
            <Row icon={LogOut} label="Sign out" hint="Sign out of this device" onClick={() => setConfirmLogout(true)} tone="danger" />
          </div>
        </section>
      </div>

      {confirmLogout && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Sign out" onClick={() => { if (!loggingOut) setConfirmLogout(false); }}>
          <div className="w-full max-w-md rounded-[1.5rem] bg-paper p-5 shadow-lift" onClick={(e) => e.stopPropagation()}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Sign out</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Leave this account?</h2>
            <p className="mt-2 text-[13px] leading-6 text-espresso/60">You’ll need to sign in again to view your orders and account details.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setConfirmLogout(false)} disabled={loggingOut} className="inline-flex flex-1 items-center justify-center rounded-full border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:bg-cream/50 disabled:opacity-60 [touch-action:manipulation]">
                Cancel
              </button>
              <button type="button" onClick={() => void logout()} disabled={loggingOut} className="inline-flex flex-1 items-center justify-center rounded-full bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60 [touch-action:manipulation]">
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

