"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock, LogOut, Mail, Package, Shield, ShoppingBag, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { LoadingState } from "@/components/ui/loading-state";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";
import type { Order } from "@bijou/shared";

interface UserAccount {
  fullName: string;
  email: string;
  role: string;
}

const roleLabels: Record<string, string> = {
  CUSTOMER: "Customer",
  ADMIN: "Administrator",
  MANAGER: "Manager",
  KITCHEN_STAFF: "Kitchen staff",
  RIDER: "Rider",
};

function statusTone(status: string) {
  const s = status.toUpperCase();
  if (s.includes("DELIVER") || s.includes("COMPLET") || s.includes("PAID") || s.includes("SUCCESS")) return "bg-leaf-pale text-forest";
  if (s.includes("CANCEL") || s.includes("FAIL")) return "bg-red-50 text-red-700";
  if (s.includes("PENDING") || s.includes("PREPAR") || s.includes("READY") || s.includes("ASSIGN")) return "bg-amber-50 text-amber-800";
  return "bg-cream text-espresso/70";
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AccountPageClient() {
  const router = useRouter();
  const [user, setUser] = useState<UserAccount | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingRef, setRetryingRef] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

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
        if (mounted) router.replace("/login");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  async function logout() {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
  }

  async function retryPayment(reference: string) {
    if (retryingRef) return;
    setRetryingRef(reference);
    setRetryError(null);
    try {
      const data = await apiFetch<{ authorizationUrl: string | null }>(`/orders/${encodeURIComponent(reference)}/retry-payment`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setRetryError("Unable to start payment retry. Please try again.");
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : "Unable to retry payment.");
    } finally {
      setRetryingRef(null);
    }
  }

  if (loading) {
    return (
      <div className="container-bijou py-16">
        <LoadingState message="Opening your account..." />
      </div>
    );
  }
  if (!user) return null;

  const firstName = user.fullName.split(" ")[0] || "there";
  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const recentOrders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="container-bijou pb-16 pt-6 sm:pt-10">
      <Reveal>
        <div className="flex items-start justify-between gap-4 border-b border-line pb-6 sm:pb-8">
          <div>
            <h1 className="font-display text-[clamp(2.6rem,7vw,5rem)] leading-[0.92] tracking-[0.01em] text-ink">
              Hello, <span className="italic-accent text-forest">{firstName}.</span>
            </h1>
            <Link href="/menu" className="link-underline mt-3 inline-flex shrink-0">
              Browse menu <ArrowUpRight size={14} />
            </Link>
          </div>
          <Button variant="outline" onClick={logout} className="shrink-0">
            <LogOut size={15} /> Sign out
          </Button>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-8">
        <div className="space-y-6">
          <Reveal>
            <section className="overflow-hidden rounded-[2rem] border border-line bg-paper shadow-soft">
              <div className="relative bg-forest px-6 py-7 text-cream-light sm:px-7">
                <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/10" />
                <div aria-hidden="true" className="pointer-events-none absolute right-10 bottom-0 h-20 w-20 rounded-full bg-leaf/10" />
                <div className="relative flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/20 bg-cream-light/10 font-display text-2xl text-cream-light sm:h-[4.5rem] sm:w-[4.5rem] sm:text-3xl">
                    {initials || "B"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-leaf/90">Profile</p>
                    <h2 className="mt-1 truncate font-display text-3xl leading-none text-cream-light sm:text-[2.5rem]">{user.fullName}</h2>
                    <p className="mt-2 truncate text-[13px] text-cream-light/70">{user.email}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-px bg-line sm:grid-cols-2">
                <div className="bg-paper px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-forest">
                    <Mail size={15} />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Email</p>
                  </div>
                  <p className="mt-2 truncate text-sm font-medium text-ink">{user.email}</p>
                </div>
                <div className="bg-paper px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-forest">
                    <Shield size={15} />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Role</p>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{roleLabels[user.role] || user.role}</p>
                </div>
                <div className="bg-paper px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-forest">
                    <UserRound size={15} />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Account</p>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">Bijou customer profile</p>
                </div>
                <div className="bg-paper px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-forest">
                    <Clock size={15} />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Orders</p>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{recentOrders.length} placed</p>
                </div>
              </div>
            </section>
          </Reveal>

          <Reveal delay={0.05}>
            <section className="rounded-[2rem] border border-line bg-paper p-5 shadow-soft sm:p-6">
              <p className="eyebrow">Quick actions</p>
              <div className="mt-4 space-y-2">
                {[
                  { href: "/menu", label: "Browse the menu", description: "Discover something fresh", icon: ShoppingBag },
                  { href: "/cart", label: "View your bag", description: "Review items before checkout", icon: Package },
                  { href: "/orders", label: "Order history", description: "See your past and current orders", icon: Clock },
                  { href: "/checkout", label: "Checkout", description: "Complete your current order", icon: ArrowUpRight },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-center gap-3 rounded-2xl border border-transparent px-3 py-3 transition hover:border-line hover:bg-cream/40"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-forest transition group-hover:bg-leaf-pale">
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{item.label}</span>
                        <span className="block text-[12px] text-espresso/50">{item.description}</span>
                      </span>
                      <ArrowUpRight size={15} className="shrink-0 text-espresso/30 transition group-hover:text-forest" />
                    </Link>
                  );
                })}
              </div>
            </section>
          </Reveal>
        </div>

        <Reveal delay={0.08}>
          <section className="rounded-[2rem] border border-line bg-paper p-5 shadow-soft sm:p-6 lg:min-h-full">
            <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
              <div>
                <p className="eyebrow">Order history</p>
                <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">Recent orders</h2>
              </div>
              {recentOrders.length > 0 && (
                <Link href="/orders" className="text-[12px] font-medium text-forest transition hover:text-forest-deep">
                  View all
                </Link>
              )}
            </div>

            {recentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-forest">
                  <Package size={22} />
                </div>
                <p className="mt-4 font-display text-2xl text-ink">No orders yet</p>
                <p className="mt-2 max-w-sm text-[13px] leading-6 text-espresso/55">
                  When you place an order, it will show up here with its status and tracking link.
                </p>
                <Link href="/menu" className="mt-5">
                  <Button>Explore the menu</Button>
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {retryError && <p className="text-sm text-red-600">{retryError}</p>}
                {recentOrders.map((order) => {
                  const canRetry = order.payment?.status !== "SUCCESS" && order.orderStatus === "PENDING_PAYMENT";
                  return (
                    <div key={order.id} className="rounded-2xl border border-line bg-cream/20 p-4 transition hover:border-forest/15 hover:bg-cream/40 sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink">{order.reference}</p>
                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${statusTone(order.orderStatus)}`}>
                              {formatStatus(order.orderStatus)}
                            </span>
                          </div>
                          <p className="mt-1 text-[12px] text-espresso/50">
                            {new Date(order.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                            {" · "}
                            {new Date(order.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start sm:gap-1">
                          <p className="font-display text-xl text-forest sm:text-2xl">{formatGhs(order.totalPesewas)}</p>
                          <Link href={`/tracking/${encodeURIComponent(order.reference)}`} className="inline-flex items-center gap-1 text-[11px] font-medium text-espresso/45 transition hover:text-forest">
                            View details <ArrowUpRight size={13} />
                          </Link>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3 text-[11px] text-espresso/50">
                        <span>Payment: {formatStatus(order.payment?.status || "pending")}</span>
                        <div className="flex items-center gap-3">
                          {canRetry && (
                            <button type="button" onClick={() => retryPayment(order.reference)} disabled={retryingRef === order.reference} className="inline-flex items-center justify-center rounded-full bg-forest px-3.5 py-2 text-[11px] font-semibold text-cream-light transition hover:bg-forest-deep disabled:opacity-60">
                              {retryingRef === order.reference ? "Starting..." : "Retry Payment"}
                            </button>
                          )}
                          <Link href={`/tracking/${encodeURIComponent(order.reference)}`} className="font-medium text-forest/80 hover:text-forest">Track order</Link>
                        </div>
                      </div>
                      {canRetry && <p className="mt-2 text-[12px] text-amber-700">Payment not completed. Your order is saved and you can try again.</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
}
