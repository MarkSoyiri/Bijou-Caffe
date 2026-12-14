"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Clock3, Package, RotateCcw, ShoppingBag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import type { Order } from "@bijou/shared";

type Filter = "all" | "active" | "completed" | "cancelled";

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Pending payment",
  AWAITING_CONFIRMATION: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY_FOR_PICKUP: "Ready for pickup",
  READY_FOR_COLLECTION: "Ready for collection",
  RIDER_ASSIGNED: "Rider assigned",
  RIDER_ACCEPTED: "Rider accepted",
  COLLECTED: "Collected",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  DELIVERY_FAILED: "Delivery failed",
  CUSTOMER_COLLECTED: "Collected",
  COMPLETED: "Completed",
};

function statusLabel(status: string) {
  return STATUS_LABELS[status] || status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusTone(status: string) {
  const s = status.toUpperCase();
  if (s.includes("DELIVERED") || s === "COMPLETED" || s.includes("COLLECTED")) return "bg-[#edf5ea] text-[#4f6f40]";
  if (s.includes("CANCEL") || s.includes("FAIL")) return "bg-red-50 text-red-700";
  if (s.includes("PENDING_PAYMENT")) return "bg-amber-50 text-amber-800";
  if (s.includes("PREPAR") || s.includes("READY") || s.includes("ASSIGN") || s.includes("OUT_FOR_DELIVERY") || s.includes("CONFIRM") || s.includes("ACCEPT")) return "bg-[#f3f6ef] text-forest";
  return "bg-cream text-espresso/70";
}

function paymentTone(status?: string) {
  const s = (status || "").toUpperCase();
  if (s === "SUCCESS") return "text-[#4f6f40]";
  if (s === "FAILED") return "text-red-600";
  return "text-amber-700";
}

function isCancelled(order: Order) {
  const s = order.orderStatus.toUpperCase();
  return s.includes("CANCEL") || s.includes("FAILED");
}

function isCompleted(order: Order) {
  const s = order.orderStatus.toUpperCase();
  return s === "DELIVERED" || s === "COMPLETED" || s === "CUSTOMER_COLLECTED" || s.includes("COLLECTED");
}

function isActive(order: Order) {
  return !isCancelled(order) && !isCompleted(order);
}

function canRetryPayment(order: Order) {
  return order.payment?.status !== "SUCCESS" && order.orderStatus === "PENDING_PAYMENT";
}

function progressFor(status: string) {
  const s = status.toUpperCase();
  if (s === "PENDING_PAYMENT" || s === "AWAITING_CONFIRMATION") return { step: 1, total: 4, label: "Placed" };
  if (s === "CONFIRMED") return { step: 2, total: 4, label: "Confirmed" };
  if (s === "PREPARING") return { step: 2, total: 4, label: "Preparing" };
  if (s.includes("READY") || s.includes("ASSIGNED") || s.includes("ACCEPTED")) return { step: 3, total: 4, label: "Ready" };
  if (s === "OUT_FOR_DELIVERY" || s === "COLLECTED") return { step: 3, total: 4, label: "On the way" };
  if (s === "DELIVERED" || s === "COMPLETED" || s === "CUSTOMER_COLLECTED") return { step: 4, total: 4, label: "Done" };
  return null;
}

function itemsSummary(order: Order) {
  const names = order.items.map((i) => `${i.quantity}× ${i.name}`);
  if (names.length === 0) return "Order";
  const first = names.slice(0, 2).join(", ");
  const extra = names.length - 2;
  return extra > 0 ? `${first} +${extra} more` : first;
}

function dateLabel(value: string) {
  const d = new Date(value);
  return `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

function OrderSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-[1.25rem] border border-line bg-paper p-4">
          <div className="flex items-start gap-3">
            <div className="h-14 w-14 animate-pulse rounded-2xl bg-cream" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-24 animate-pulse rounded-full bg-cream" />
              <div className="h-3 w-40 animate-pulse rounded-full bg-cream" />
              <div className="h-3 w-28 animate-pulse rounded-full bg-cream" />
            </div>
            <div className="h-5 w-16 animate-pulse rounded-full bg-cream" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function OrdersPageClient() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [retryingRef, setRetryingRef] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  async function loadOrders() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch<{ user: unknown }>("/auth/me");
      const myOrders = await apiFetch<{ orders: Order[] }>("/orders/my");
      setOrders([...(myOrders.orders || [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to load orders.";
      if (msg.toLowerCase().includes("unauthor") || msg.toLowerCase().includes("auth")) {
        router.replace("/login");
        return;
      }
      setError("Couldn't load your orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const counts = useMemo(() => ({
    all: orders.length,
    active: orders.filter(isActive).length,
    completed: orders.filter(isCompleted).length,
    cancelled: orders.filter(isCancelled).length,
  }), [orders]);

  const filtered = useMemo(() => {
    if (filter === "active") return orders.filter(isActive);
    if (filter === "completed") return orders.filter(isCompleted);
    if (filter === "cancelled") return orders.filter(isCancelled);
    return orders;
  }, [orders, filter]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      <div className="pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">BIJOU</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.8rem]">My Orders</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-espresso/60">Track and manage your orders.</p>
      </div>

      <div className="sticky top-[calc(4.5rem+env(safe-area-inset-top,0px))] z-10 -mx-4 bg-white/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 sm:top-[calc(5rem+env(safe-area-inset-top,0px))]">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {([
            { key: "all", label: "All", count: counts.all },
            { key: "active", label: "Active", count: counts.active },
            { key: "completed", label: "Completed", count: counts.completed },
            { key: "cancelled", label: "Cancelled", count: counts.cancelled },
          ] as const).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition active:scale-[0.98] [touch-action:manipulation] ${
                  active ? "border-forest bg-forest text-cream-light" : "border-line bg-paper text-espresso/70 hover:bg-cream/50"
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] ${active ? "text-cream-light/75" : "text-espresso/40"}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3">
        {retryError && <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{retryError}</p>}

        {loading ? (
          <OrderSkeleton />
        ) : error ? (
          <div className="rounded-[1.25rem] border border-line bg-paper px-5 py-10 text-center shadow-soft">
            <p className="font-display text-2xl text-ink">Couldn&apos;t load orders</p>
            <p className="mt-2 text-[13px] text-espresso/60">{error}</p>
            <button type="button" onClick={() => void loadOrders()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream-light transition hover:bg-forest-deep active:scale-[0.98] [touch-action:manipulation]">
              <RotateCcw size={14} /> Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[1.25rem] border border-line bg-paper px-6 py-12 text-center shadow-soft">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cream text-forest">
              <Package size={22} />
            </div>
            <p className="mt-4 font-display text-3xl text-ink">{orders.length === 0 ? "No orders yet" : "No orders here"}</p>
            <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-espresso/55">
              {orders.length === 0 ? "Your next favourite meal is waiting." : "Try a different filter."}
            </p>
            {orders.length === 0 && (
              <Link href="/menu" className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep">
                <ShoppingBag size={15} /> Explore Menu
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => {
              const retry = canRetryPayment(order);
              const active = isActive(order);
              const progress = active ? progressFor(order.orderStatus) : null;
              const thumb = order.items.find((i) => i.image)?.image || null;
              return (
                <article key={order.id} className="overflow-hidden rounded-[1.25rem] border border-line bg-paper shadow-[0_1px_2px_rgba(23,20,17,0.03)]">
                  <Link href={`/tracking/${encodeURIComponent(order.reference)}`} className="block p-4 transition active:bg-cream/30 [touch-action:manipulation]">
                    <div className="flex items-start gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-cream">
                        {thumb ? (
                          <Image src={thumb} alt="" fill sizes="56px" className="object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-forest/60">
                            <ShoppingBag size={20} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-ink">{order.reference}</p>
                            <p className="mt-0.5 text-[11px] text-espresso/45">{dateLabel(order.createdAt)}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusTone(order.orderStatus)}`}>
                            {statusLabel(order.orderStatus)}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-1 text-[12px] leading-5 text-espresso/65">{itemsSummary(order)}</p>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="text-[13px] font-semibold text-ink">{formatGhs(order.totalPesewas)}</p>
                          <p className={`text-[11px] font-medium ${paymentTone(order.payment?.status)}`}>
                            {order.payment?.status === "SUCCESS" ? "Paid" : statusLabel(order.payment?.status || "PENDING")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {progress && (
                      <div className="mt-3">
                        <div className="flex gap-1">
                          {Array.from({ length: progress.total }).map((_, i) => (
                            <span key={i} className={`h-1 flex-1 rounded-full ${i < progress.step ? "bg-forest" : "bg-line"}`} />
                          ))}
                        </div>
                        <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-espresso/40">{progress.label}</p>
                      </div>
                    )}
                  </Link>

                  <div className="flex items-center justify-between gap-3 border-t border-line/70 bg-cream/20 px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-espresso/45">
                      <Clock3 size={12} />
                      <span className="truncate">
                        {active && (order as any).estimate
                          ? ((order as any).fulfilmentType === "DELIVERY" ? `Est. delivery ${(order as any).estimate.label}` : `Est. ready ${(order as any).estimate.prepLabel}`)
                          : active ? "Active order" : isCancelled(order) ? "Closed" : "Completed"}
                      </span>
                    </div>
                    {retry ? (
                      <button
                        type="button"
                        onClick={() => void retryPayment(order.reference)}
                        disabled={retryingRef === order.reference}
                        className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-[11px] font-semibold text-cream-light transition hover:bg-forest-deep active:scale-[0.98] disabled:opacity-60 [touch-action:manipulation]"
                      >
                        <RotateCcw size={12} className={retryingRef === order.reference ? "animate-spin" : ""} />
                        {retryingRef === order.reference ? "Starting..." : "Pay now"}
                      </button>
                    ) : (
                      <Link href={`/tracking/${encodeURIComponent(order.reference)}`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest">
                        {active ? "Track order" : "View details"}
                        <ChevronRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
