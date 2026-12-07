"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Clock3,
  Headphones,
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
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import type { Order } from "@bijou/shared";

interface UserAccount {
  fullName: string;
  email: string;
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
  const [user, setUser] = useState<UserAccount | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ user: UserAccount }>("/auth/me")
      .then(async (data) => {
        if (!mounted) return;
        setUser(data.user);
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

  if (loading) return <Skeleton />;

  if (authChecked && !user) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
        <div className="pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">BIJOU</p>
          <h1 className="mt-2 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.8rem]">Account</h1>
          <p className="mt-1.5 text-[13px] leading-6 text-espresso/60">Sign in to manage your orders and details.</p>
        </div>

        <div className="rounded-[1.5rem] border border-[#dbe7d3] bg-gradient-to-br from-[#f7faf4] to-[#e7f0df] p-6 shadow-soft">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-forest shadow-sm">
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

        <div className="mt-4 overflow-hidden rounded-[1.25rem] border border-[#e7dfd0] bg-gradient-to-br from-[#fdfaf4] to-[#f6eedf]">
          <div className="bg-forest px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Explore</p>
          </div>
          <div className="divide-y divide-[#e7dfd0]/70 border-t border-[#e7dfd0]/70">
            <Row href="/menu" icon={ShoppingBag} label="Browse menu" hint="Order your favourites" iconClassName="bg-[#eef5ea] text-forest" />
            <Row href="/contact" icon={Headphones} label="Contact Bijou" hint="Get help or ask a question" iconClassName="bg-[#f3e6cf] text-[#8a6430]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const firstName = user.fullName.split(" ")[0] || "there";
  const initials = user.fullName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "B";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      <div className="pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">BIJOU</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.8rem]">Account</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-espresso/60">Hi {firstName}, manage your profile and orders.</p>
      </div>

      <section className="rounded-[1.5rem] border border-[#cfe0c4] bg-gradient-to-br from-[#f7faf4] via-[#eff6e9] to-[#e2eeda] p-5 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-forest font-display text-2xl text-cream-light shadow-[0_8px_18px_rgba(102,139,83,0.35)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[2rem] leading-none text-ink">{user.fullName}</p>
            <p className="mt-2 truncate text-[13px] text-espresso/60">{user.email}</p>
            {user.phone && <p className="mt-0.5 text-[12px] text-espresso/45">{user.phone}</p>}
          </div>
        </div>
      </section>



      <div className="mt-4 space-y-4">
        <section className="overflow-hidden rounded-[1.25rem] border border-[#dbe7d3] bg-gradient-to-br from-[#f7faf4] to-[#e9f1e2]">
          <div className="bg-forest px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">My Activity</p>
          </div>
          <div className="divide-y divide-[#dbe7d3]/80 border-t border-[#dbe7d3]/80">
            <Row href="/orders" icon={Package} label="My Orders" hint="View order history and details" iconClassName="bg-white text-forest shadow-sm" />
            {activeOrder && (
              <Row href={`/tracking/${encodeURIComponent(activeOrder.reference)}`} icon={Clock3} label="Track active order" hint={activeOrder.reference} iconClassName="bg-amber-50 text-amber-700" />
            )}
            <Row href="/cart" icon={ShoppingBag} label="My Bag" hint="Review items before checkout" iconClassName="bg-[#f8f1e6] text-[#8a6430]" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.25rem] border border-[#ece0cb] bg-gradient-to-br from-[#fdfaf3] to-[#f6ecd8]">
          <div className="bg-forest px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Support</p>
          </div>
          <div className="divide-y divide-[#ece0cb]/80 border-t border-[#ece0cb]/80">
            <Row href="/contact" icon={Headphones} label="Contact Bijou" hint="Help, questions, or feedback" iconClassName="bg-white text-[#8a6430] shadow-sm" />
            <Row href="https://maps.app.goo.gl/E2VeWS9o6UtzveKx6" icon={MapPin} label="Visit Bijou" hint="Get directions to the cafe" iconClassName="bg-white text-[#b0523f] shadow-sm" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.25rem] border border-[#e2e4dc] bg-gradient-to-br from-[#fcfcfa] to-[#eef0e8]">
          <div className="bg-forest px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream-light">Account</p>
          </div>
          <div className="divide-y divide-[#e2e4dc]/80 border-t border-[#e2e4dc]/80">
            <div className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-forest shadow-sm"><Mail size={17} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">Email</span>
                <span className="block truncate text-[11px] leading-5 text-espresso/45">{user.email}</span>
              </span>
            </div>
            {user.phone && (
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-forest shadow-sm"><Phone size={17} /></span>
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

