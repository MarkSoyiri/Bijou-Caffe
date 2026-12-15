"use client";

import { useEffect, useMemo, useState } from "react";
import { connectSocket, getSocket } from "@/lib/socket";
import Link from "next/link";
import { ArrowLeft, Bike, CheckCircle2, ChefHat, ChevronDown, Clock3, MapPin, Package, Phone, RefreshCw, ShoppingBag, Truck, XCircle } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import type { Order, PublicOrderTracking } from "@bijou/shared";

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

type Stage = { key: string; label: string; icon: typeof Clock3; message: string };

function stagesFor(isPickup: boolean): Stage[] {
  return [
    { key: "placed", label: "Order Placed", icon: ShoppingBag, message: "Your order has been received." },
    { key: "confirmed", label: "Order Confirmed", icon: CheckCircle2, message: "Your order has been confirmed." },
    { key: "preparing", label: "Preparing Your Food", icon: ChefHat, message: "Our kitchen is preparing your meal." },
    { key: "ready", label: isPickup ? "Ready for Pickup" : "Ready for Dispatch", icon: Package, message: isPickup ? "Your order is ready for pickup." : "Your order is ready for dispatch." },
    { key: "out", label: isPickup ? "Collected" : "Out for Delivery", icon: isPickup ? CheckCircle2 : Truck, message: isPickup ? "Your order has been collected." : "Your rider is on the way." },
    { key: "done", label: isPickup ? "Completed" : "Delivered", icon: CheckCircle2, message: isPickup ? "Your order is complete." : "Your order has been delivered." },
  ];
}

function stageIndex(status: string, isPickup: boolean): number {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "COMPLETED" || s === "CUSTOMER_COLLECTED") return 5;
  if (isPickup) {
    if (s === "COLLECTED") return 5;
    if (s.includes("READY")) return 3;
  } else {
    if (s === "OUT_FOR_DELIVERY" || s === "COLLECTED") return 4;
    if (s.includes("READY") || s.includes("RIDER")) return 3;
  }
  if (s === "PREPARING") return 2;
  if (s === "CONFIRMED") return 1;
  return 0; // PENDING_PAYMENT / AWAITING_CONFIRMATION / unknown
}

function statusLabel(status: string) {
  return STATUS_LABELS[status] || status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function isException(status: string) {
  const s = status.toUpperCase();
  return s.includes("CANCEL") || s.includes("FAIL");
}

function formatTime(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function timeForStage(stageKey: string, tracking: PublicOrderTracking): string | null {
  const history = tracking.statusHistory || [];
  const find = (...statuses: string[]) => {
    const found = history.find((h) => statuses.includes(h.status));
    return found?.createdAt ? formatTime(found.createdAt) : null;
  };
  switch (stageKey) {
    case "placed": return formatTime(tracking.createdAt);
    case "confirmed": return find("CONFIRMED");
    case "preparing": return find("PREPARING");
    case "ready": return find("READY_FOR_PICKUP", "READY_FOR_COLLECTION", "RIDER_ASSIGNED", "RIDER_ACCEPTED");
    case "out": return find("OUT_FOR_DELIVERY", "COLLECTED");
    case "done": return find("DELIVERED", "COMPLETED", "CUSTOMER_COLLECTED");
    default: return null;
  }
}

export function TrackingPageClient({ reference }: { reference: string }) {
  const [tracking, setTracking] = useState<PublicOrderTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneNeeded, setPhoneNeeded] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  async function load(p?: string, manual = false) {
    if (manual) setRefreshing(true);
    try {
      const qs = p ? `?phone=${encodeURIComponent(p)}` : "";
      const data = await apiFetch<{ tracking: PublicOrderTracking; order?: Order; canViewFull: boolean }>(
        `/orders/tracking/${encodeURIComponent(reference)}${qs}`,
      );
      setTracking((prev) => {
        if (!prev) {
          const s = data.tracking.orderStatus;
          const done = s === "DELIVERED" || s === "COMPLETED" || s === "CUSTOMER_COLLECTED" || s.includes("CANCEL") || s.includes("FAIL");
          if (done) setSummaryOpen(true);
        }
        return data.tracking;
      });
      setPhoneNeeded(false);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Unable to load order tracking.";
      if (err instanceof ApiClientError && err.status === 403 && msg.toLowerCase().includes("phone")) {
        setPhoneNeeded(true);
        setError(null);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function retryPayment() {
    if (!tracking || retrying) return;
    setRetrying(true);
    setRetryError(null);
    try {
      const body = phone.trim() ? { phone: phone.trim() } : {};
      const data = await apiFetch<{ order: Order; authorizationUrl: string | null }>(
        `/orders/${encodeURIComponent(tracking.reference)}/retry-payment`,
        { method: "POST", body: JSON.stringify(body) },
      );
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setRetryError("Unable to start payment retry. Please try again.");
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Unable to retry payment.";
      if (err instanceof ApiClientError && err.status === 403) {
        setPhoneNeeded(true);
        setRetryError("Enter the phone number used for this order, then retry.");
      } else {
        setRetryError(msg);
      }
    } finally {
      setRetrying(false);
    }
  }

  async function cancelOrder() {
    if (!tracking || cancelling) return;
    if (!window.confirm("Cancel this unpaid order? This cannot be undone.")) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await apiFetch(`/orders/${encodeURIComponent(tracking.reference)}/cancel`, { method: "POST" });
      await load(phone || undefined, true);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Unable to cancel this order right now.";
      if (err instanceof ApiClientError && err.status === 403) {
        setPhoneNeeded(true);
        setCancelError("Enter the phone number used for this order, then try again.");
      } else {
        setCancelError(msg);
      }
    } finally {
      setCancelling(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => { if (active) await load(phone || undefined); })();
    const id = setInterval(() => {
      if (!phoneNeeded && document.visibilityState === "visible") void load(phone || undefined);
    }, 15000);
    const onVisible = () => { if (document.visibilityState === "visible" && !phoneNeeded) void load(phone || undefined); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; clearInterval(id); document.removeEventListener("visibilitychange", onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference, phoneNeeded]);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;
    const onEstimate = (payload: any) => {
      if (!payload || payload.reference !== reference) return;
      if (payload.estimate) {
        setTracking((prev) => (prev ? ({ ...prev, estimate: payload.estimate } as any) : prev));
        setLastUpdated(new Date());
      }
    };
    socket.on("order:estimate_updated", onEstimate);
    return () => {
      socket.off("order:estimate_updated", onEstimate);
    };
  }, [reference]);

  const isPickup = tracking?.fulfilmentType === "PICKUP";
  const stages = useMemo(() => stagesFor(isPickup), [isPickup]);
  const currentIndex = tracking ? stageIndex(tracking.orderStatus, isPickup) : 0;
  const exceptional = tracking ? isException(tracking.orderStatus) : false;

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-4 sm:px-6 sm:pt-8">
        <div className="h-10 w-10 animate-pulse rounded-full bg-cream" />
        <div className="mt-5 h-3 w-20 animate-pulse rounded-full bg-cream" />
        <div className="mt-3 h-10 w-56 animate-pulse rounded-full bg-cream" />
        <div className="mt-6 space-y-4">
          <div className="h-40 animate-pulse rounded-[1.5rem] bg-cream" />
          <div className="h-64 animate-pulse rounded-[1.5rem] bg-cream" />
        </div>
      </div>
    );
  }

  if (phoneNeeded && !tracking) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 pb-10 pt-6 sm:px-6">
        <div className="surface p-5 sm:p-6">
          <h1 className="font-display text-3xl text-ink">Track Order</h1>
          <p className="mt-2 text-sm text-espresso/65">Enter the phone number used for this order.</p>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); setLoading(true); void load(phone); }}>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="flex-1 rounded-xl border border-line px-4 py-3 text-sm" inputMode="tel" />
            <button className="rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-cream-light [touch-action:manipulation]">Verify</button>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      </div>
    );
  }

  if (error || !tracking) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 pb-10 pt-6 sm:px-6">
        <div className="surface p-5 sm:p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cream text-forest"><Package size={22} /></div>
          <h1 className="mt-4 font-display text-3xl text-ink">Order not found</h1>
          <p className="mt-2 text-sm text-espresso/65">{error || "We couldn't find this order."}</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button type="button" onClick={() => { setLoading(true); setError(null); void load(phone || undefined); }} className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink [touch-action:manipulation]">Try again</button>
            <Link href="/" className="rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream-light">Go home</Link>
          </div>
        </div>
      </div>
    );
  }

  const trackingExt = tracking as PublicOrderTracking & {
    rider?: { fullName?: string; profilePhoto?: string; phone?: string; currentLocation?: { lat?: number; lng?: number; updatedAt?: string } | null };
    deliveryTracking?: { status?: string; estimatedArrivalAt?: string | null; failureReason?: string | null } | null;
  };
  const rider = trackingExt.rider;
  const dt = trackingExt.deliveryTracking;
  const currentStage = exceptional ? null : stages[currentIndex];
  const statusMessage = exceptional
    ? (tracking.orderStatus === "CANCELLED" ? "This order was cancelled." : dt?.failureReason || "There was an issue with this order.")
    : currentStage?.message || statusLabel(tracking.orderStatus);
  const eta = dt?.estimatedArrivalAt ? formatTime(dt.estimatedArrivalAt) : null;
  const showRider = !isPickup && !!rider && ["RIDER_ASSIGNED", "RIDER_ACCEPTED", "COLLECTED", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"].includes(tracking.orderStatus);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-ink transition active:scale-[0.97] hover:bg-cream [touch-action:manipulation]" aria-label="Home">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Track Order</p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-forest">{tracking.reference}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void load(phone || undefined, true)} aria-label="Refresh" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-ink transition active:scale-[0.97] hover:bg-cream [touch-action:manipulation]">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </button>
          <Link href="/contact" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-ink transition active:scale-[0.97] hover:bg-cream [touch-action:manipulation]" aria-label="Help">
            <Phone size={16} />
          </Link>
        </div>
      </div>

      <div className="mt-5 rounded-[1.5rem] border border-line bg-paper p-5 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${exceptional ? "text-red-600" : "text-accent"}`}>
              {exceptional ? "Order update" : isPickup ? "Pickup status" : "Delivery status"}
            </p>
            <h1 className="mt-2 font-display text-[2rem] leading-[0.95] tracking-[0.01em] text-ink sm:text-[2.6rem]">
              {exceptional ? statusLabel(tracking.orderStatus) : (currentStage?.label || statusLabel(tracking.orderStatus))}
            </h1>
            <p className="mt-2 text-[13px] leading-6 text-espresso/65">{statusMessage}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${tracking.payment.status === "SUCCESS" ? "bg-[#edf5ea] text-[#4f6f40]" : "bg-amber-50 text-amber-800"}`}>
            {tracking.payment.status === "SUCCESS" ? "Paid" : tracking.payment.status}
          </span>
        </div>

        {(eta || tracking.estimate) && !exceptional && tracking.orderStatus !== "PENDING_PAYMENT" && (
          <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[#f7faf4] px-3.5 py-2.5 text-[12px] text-espresso/70 ring-1 ring-[#dcebd2]">
            <Clock3 size={14} className="text-forest" />
            <span>
              {isPickup ? "Estimated ready: " : "Estimated arrival: "}
              <span className="font-semibold text-ink">
                {tracking.estimate ? (isPickup ? tracking.estimate.prepLabel : tracking.estimate.label) : eta}
              </span>
            </span>
            {!isPickup && (tracking.estimate as any)?.isLiveRoute && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#4f6f40] ring-1 ring-[#dcebd2]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#7ACD5D]" />
                Live
              </span>
            )}
          </div>
        )}
        {lastUpdated && (
          <p className="mt-3 text-[10px] text-espresso/35">Updated {lastUpdated.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p>
        )}
      </div>

      {tracking.payment.status !== "SUCCESS" && tracking.orderStatus === "PENDING_PAYMENT" && (
        <div className="mt-4 rounded-[1.25rem] border border-amber-200 bg-amber-50/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">{(tracking.payment.status === "FAILED" || tracking.payment.status === "ABANDONED") ? "Payment not completed" : "Awaiting payment"}</p>
          <p className="mt-2 text-sm font-medium text-ink">{(tracking.payment.status === "FAILED" || tracking.payment.status === "ABANDONED") ? "Payment not completed" : "Your order has been received!"}</p>
          <p className="mt-1 text-sm text-espresso/70">{(tracking.payment.status === "FAILED" || tracking.payment.status === "ABANDONED") ? "Your payment wasn\u2019t completed. Your order is still saved, but it hasn\u2019t been confirmed. Please try again to complete your order." : "We\u2019ve received your order, but it isn\u2019t confirmed yet. Please complete your payment to confirm your order."}</p>
          <div className="mt-3 space-y-1.5 text-sm">
            <div className="flex items-center justify-between gap-3"><span className="text-espresso/55">Order reference</span><span className="font-semibold text-ink">{tracking.reference}</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-espresso/55">Payment status</span><span className="font-semibold text-amber-800">Awaiting Payment</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-espresso/55">Amount due</span><span className="font-semibold text-ink">{formatGhs(tracking.totalPesewas)}</span></div>
          </div>
          {phoneNeeded && (
            <div className="mt-3">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso/50">Phone number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" placeholder="e.g. 0500000000" inputMode="tel" />
            </div>
          )}
          {retryError && <p className="mt-2 text-sm text-red-600">{retryError}</p>}
          {cancelError && <p className="mt-2 text-sm text-red-600">{cancelError}</p>}
          <button type="button" onClick={retryPayment} disabled={retrying || cancelling} className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep active:scale-[0.98] disabled:opacity-60 [touch-action:manipulation]">
            {retrying ? "Starting..." : "Complete Payment"}
          </button>
          <button type="button" onClick={cancelOrder} disabled={cancelling || retrying} className="mt-2 inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-espresso/70 transition hover:bg-cream disabled:opacity-60 [touch-action:manipulation]">
            {cancelling ? "Cancelling..." : "Cancel Order"}
          </button>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-4">
          <div className="surface p-5 sm:p-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Order progress</h2>
            <div className="mt-4">
              {exceptional ? (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600"><XCircle size={18} /></span>
                  </div>
                  <div className="pb-1">
                    <p className="text-sm font-semibold text-ink">{statusLabel(tracking.orderStatus)}</p>
                    <p className="mt-1 text-[12px] text-espresso/55">{statusMessage}</p>
                    <p className="mt-1 text-[11px] text-espresso/40">{formatTime(tracking.updatedAt) || ""}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col">
                  {stages.map((stage, index) => {
                    const Icon = stage.icon;
                    const done = index < currentIndex;
                    const current = index === currentIndex;
                    const upcoming = index > currentIndex;
                    const time = timeForStage(stage.key, tracking);
                    return (
                      <div key={stage.key} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <span className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                            done ? "border-forest bg-forest text-cream-light" : current ? "border-forest bg-leaf-pale text-forest" : "border-line bg-white text-espresso/35"
                          }`}>
                            {done ? <CheckCircle2 size={17} /> : <Icon size={17} />}
                          </span>
                          {index < stages.length - 1 && <span className={`my-1 w-px flex-1 min-h-[28px] ${done ? "bg-forest/40" : "bg-line"}`} />}
                        </div>
                        <div className={`pb-5 ${upcoming ? "opacity-55" : ""}`}>
                          <p className={`text-sm font-semibold ${current ? "text-forest" : done ? "text-ink" : "text-espresso/55"}`}>{stage.label}</p>
                          <p className="mt-0.5 text-[12px] leading-5 text-espresso/50">
                            {current ? statusMessage : done ? "Completed" : "Upcoming"}
                          </p>
                          {time && <p className="mt-1 text-[11px] text-espresso/40">{time}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {showRider && (
            <div className="surface p-5 sm:p-6">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Your rider</h2>
              <div className="mt-4 flex items-center gap-4">
                {rider?.profilePhoto ? (
                  <img src={rider.profilePhoto} alt={rider.fullName || "Rider"} className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-forest/10 text-forest"><Bike size={22} /></div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{rider?.fullName || "Assigned rider"}</p>
                  <p className="text-sm text-espresso/60">{dt?.status ? statusLabel(dt.status) : "Assigned"}</p>
                </div>
                {rider?.phone && (
                  <a href={`tel:${rider.phone}`} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-forest transition active:scale-[0.97] [touch-action:manipulation]" aria-label="Call rider">
                    <Phone size={17} />
                  </a>
                )}
              </div>
              {rider?.currentLocation?.updatedAt && (
                <p className="mt-3 flex items-center gap-2 text-[11px] text-espresso/50">
                  <MapPin size={13} /> Location updated {formatTime(rider.currentLocation.updatedAt)}
                </p>
              )}
              {!isPickup && tracking.orderStatus === "OUT_FOR_DELIVERY" && !rider?.currentLocation && (
                <p className="mt-3 text-[11px] text-espresso/50">Live location is not available right now.</p>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface overflow-hidden">
            <button
              type="button"
              onClick={() => setSummaryOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left [touch-action:manipulation] sm:px-6"
              aria-expanded={summaryOpen}
            >
              <div>
                <h2 className="font-display text-2xl text-ink">Order summary</h2>
                <p className="mt-0.5 text-[12px] text-espresso/50">{tracking.items.length} item{tracking.items.length === 1 ? "" : "s"} · {formatGhs(tracking.totalPesewas)}</p>
              </div>
              <ChevronDown size={18} className={`shrink-0 text-espresso/45 transition-transform ${summaryOpen ? "rotate-180" : ""}`} />
            </button>
            {summaryOpen && (
              <div className="border-t border-line px-5 pb-5 pt-4 sm:px-6">
                <div className="space-y-3">
                  {tracking.items.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="text-espresso/75"><span className="font-semibold text-ink">{item.quantity}×</span> {item.name}</p>
                        {item.selections?.length > 0 && <p className="mt-0.5 text-[11px] leading-5 text-espresso/45">{item.selections.map((s) => `${s.groupName}: ${s.optionLabel}`).join(" · ")}</p>}
                      </div>
                      <span className="shrink-0 font-medium text-ink">{formatGhs(item.lineTotalPesewas)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between"><span className="text-espresso/60">Subtotal</span><span>{formatGhs(tracking.subtotalPesewas)}</span></div>
                  {tracking.discountTotalPesewas > 0 && <div className="flex justify-between text-accent"><span>Discount</span><span>-{formatGhs(tracking.discountTotalPesewas)}</span></div>}
                  <div className="flex justify-between"><span className="text-espresso/60">Delivery</span><span>{formatGhs(tracking.deliveryFeePesewas)}</span></div>
                  <div className="flex justify-between border-t border-line pt-3 font-semibold text-ink"><span>Total</span><span>{formatGhs(tracking.totalPesewas)}</span></div>
                </div>
              </div>
            )}
          </div>

          <div className="surface p-5 sm:p-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">{isPickup ? "Pickup" : "Delivery"}</h3>
            <p className="mt-2 text-sm leading-6 text-ink">
              {isPickup
                ? `${tracking.pickup?.location || "Bijou Caffe"}${tracking.pickup?.pickupTime ? ` · ${tracking.pickup.pickupTime}` : ""}`
                : [tracking.delivery?.address, tracking.delivery?.area, tracking.delivery?.city, tracking.delivery?.region].filter(Boolean).join(", ") || "—"}
            </p>
            {!isPickup && (tracking as any).deliveryLocation?.lat && (tracking as any).deliveryLocation?.lng && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#dce8d6] bg-[#f8fbf6] px-3.5 py-3">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf7e8] text-[#4f7a3a] ring-1 ring-[#7ACD5D]/20">
                  <MapPin size={14} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-ink">GPS location added</p>
                    <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#7ACD5D]" aria-hidden="true" />
                  </div>
                  <p className="mt-0.5 text-[12px] text-espresso/55">Exact delivery location shared for this order.</p>
                </div>
              </div>
            )}
            <div className="mt-4 space-y-2 border-t border-line pt-4 text-[12px]">
              <div className="flex justify-between gap-3"><span className="text-espresso/50">Payment</span><span className="font-medium text-ink">{tracking.payment.status}{(() => { const ch = tracking.payment.channel || tracking.payment.method; if (!ch) return ""; const label = String(ch).replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()); return ` · Paystack · ${label}`; })()}</span></div>
              <div className="flex justify-between gap-3"><span className="text-espresso/50">Placed</span><span className="text-ink">{formatTime(tracking.createdAt) || "—"}</span></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
