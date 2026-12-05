"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Bike, CheckCircle2, ChefHat, Clock3, MapPin, Package, Phone, Truck, XCircle } from "lucide-react";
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

function iconFor(status: string) {
  if (status.includes("DELIVER") || status === "OUT_FOR_DELIVERY") return Truck;
  if (status.includes("RIDER")) return Bike;
  if (status.includes("PREPAR")) return ChefHat;
  if (status.includes("CANCEL") || status.includes("FAILED")) return XCircle;
  if (status.includes("PENDING")) return Clock3;
  if (status.includes("COMPLETED") || status.includes("COLLECTED") || status.includes("DELIVERED")) return CheckCircle2;
  return Package;
}

export function TrackingPageClient({ reference }: { reference: string }) {
  const [tracking, setTracking] = useState<PublicOrderTracking | null>(null);
  const [fullOrder, setFullOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [phoneNeeded, setPhoneNeeded] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  async function load(p?: string) {
    try {
      const qs = p ? `?phone=${encodeURIComponent(p)}` : "";
      const data = await apiFetch<{ tracking: PublicOrderTracking; order?: Order; canViewFull: boolean }>(
        `/orders/tracking/${encodeURIComponent(reference)}${qs}`,
      );
      setTracking(data.tracking);
      setFullOrder(data.order ?? null);
      setPhoneNeeded(false);
      setError(null);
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
        setRetryError("Verify the phone number used for this order, then retry payment.");
      } else {
        setRetryError(msg);
      }
    } finally {
      setRetrying(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => { if (active) await load(phone || undefined); })();
    const id = setInterval(() => { if (!phoneNeeded) void load(phone || undefined); }, 15000);
    return () => { active = false; clearInterval(id); };
  }, [reference, phoneNeeded]);

  if (loading) return <div className="container-bijou py-16 text-sm text-espresso/60">Loading order tracking...</div>;

  if (phoneNeeded && !tracking) {
    return (
      <div className="container-bijou py-16">
        <div className="surface max-w-xl p-6">
          <h1 className="font-display text-3xl text-ink">Verify your order</h1>
          <p className="mt-2 text-sm text-espresso/70">Enter the phone number used for this guest order to view tracking.</p>
          <form className="mt-4 flex gap-2" onSubmit={(e)=>{e.preventDefault(); setLoading(true); void load(phone);}}>
            <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number" className="flex-1 rounded-xl border border-line px-4 py-3 text-sm" />
            <button className="rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-cream-light">Verify</button>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      </div>
    );
  }

  if (error || !tracking) {
    return (
      <div className="container-bijou py-16">
        <div className="surface max-w-xl p-6">
          <h1 className="font-display text-3xl text-ink">Order not found</h1>
          <p className="mt-2 text-sm text-espresso/70">{error || "We couldn't find this order."}</p>
          <Link href="/" className="mt-4 inline-flex rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream-light">Go home</Link>
        </div>
      </div>
    );
  }

  const statusLabel = STATUS_LABELS[tracking.orderStatus] ?? tracking.orderStatus;
  const isPickup = tracking.fulfilmentType === "PICKUP";
  const trackingExt = tracking as PublicOrderTracking & {
    rider?: { fullName?: string; profilePhoto?: string; phone?: string; currentLocation?: { updatedAt?: string } };
    deliveryTracking?: { status?: string };
  };
  const rider = trackingExt.rider;
  const dt = trackingExt.deliveryTracking;

  return (
    <div className="container-bijou pb-16 pt-8 sm:pt-12">
      <Link href="/" className="inline-flex items-center gap-2 text-[12px] font-semibold text-espresso/60 transition hover:text-forest">
        <ArrowLeft size={14} /> Back home
      </Link>

      <div className="mt-5 max-w-2xl">
        <p className="eyebrow">Order tracking</p>
        <h1 className="display-xl mt-4 text-balance text-ink">Track your <span className="italic-accent">order.</span></h1>
        <p className="mt-4 text-[15px] leading-7 text-espresso/70">
          Reference <span className="rounded-full bg-paper px-2.5 py-1 font-mono text-[12px] font-semibold text-forest">{tracking.reference}</span>
        </p>
      </div>

      <div className="mt-9 grid gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-4">
          <div className="surface p-5 sm:p-7">
            <div className="mb-6 rounded-2xl border border-line bg-cream/35 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Current status</p>
              <p className="mt-1 font-display text-3xl text-ink">{statusLabel}</p>
              <p className="mt-1 text-sm text-espresso/60">Payment: {tracking.payment.status}</p>
            </div>

            <div className="flex flex-col gap-1">
              {tracking.statusHistory.map((step, index) => {
                const Icon = iconFor(step.status);
                const latest = index === tracking.statusHistory.length - 1;
                return (
                  <div key={`${step.status}-${step.createdAt}-${index}`} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-full border ${latest ? "border-forest bg-forest text-cream-light" : "border-line bg-cream/50 text-espresso/50"}`}>
                        <Icon size={16} />
                      </span>
                      {index < tracking.statusHistory.length - 1 && <span className="my-1 h-10 w-px bg-line" />}
                    </div>
                    <div className="pb-5">
                      <p className={`text-sm font-semibold ${latest ? "text-ink" : "text-espresso/60"}`}>{STATUS_LABELS[step.status] ?? step.status}</p>
                      <p className="mt-0.5 text-[12px] text-espresso/45">{new Date(step.createdAt).toLocaleString()}</p>
                      {step.note && <p className="mt-1 text-[12px] text-espresso/55">{step.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {tracking.payment.status !== "SUCCESS" && tracking.orderStatus === "PENDING_PAYMENT" && (
            <div className="surface p-5 sm:p-7 border-amber-200 bg-amber-50/40">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">Payment not completed</p>
              <h2 className="mt-2 font-display text-2xl text-ink">Your order is still saved.</h2>
              <p className="mt-2 text-sm text-espresso/70">Your payment wasn't completed. You can retry payment now without placing a new order.</p>
              <div className="mt-4 grid gap-2 text-sm text-espresso/70 sm:grid-cols-2">
                <div><span className="text-espresso/50">Order reference:</span> <span className="font-semibold text-ink">{tracking.reference}</span></div>
                <div><span className="text-espresso/50">Amount due:</span> <span className="font-semibold text-ink">{formatGhs(tracking.totalPesewas)}</span></div>
              </div>
              {phoneNeeded && (
                <div className="mt-4">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/50">Phone number used for this order</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" placeholder="e.g. 0500000000" />
                </div>
              )}
              {retryError && <p className="mt-3 text-sm text-red-600">{retryError}</p>}
              <button type="button" onClick={retryPayment} disabled={retrying} className="mt-4 inline-flex items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep disabled:opacity-60">
                {retrying ? "Starting payment..." : "Retry Payment"}
              </button>
            </div>
          )}

          {!isPickup && rider && (
            <div className="surface p-5 sm:p-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Your rider</p>
              <div className="mt-3 flex items-center gap-4">
                {rider.profilePhoto ? <img src={rider.profilePhoto} alt={rider.fullName} className="h-14 w-14 rounded-full object-cover" /> : <div className="h-14 w-14 rounded-full bg-forest/10 flex items-center justify-center text-forest"><Bike size={22}/></div>}
                <div>
                  <p className="font-semibold text-ink">{rider.fullName}</p>
                  <p className="text-sm text-espresso/60">{dt?.status ? STATUS_LABELS[dt.status] || dt.status : "Assigned"}</p>
                </div>
              </div>
              {rider.currentLocation && (
                <p className="mt-3 text-xs text-espresso/55 flex items-center gap-2"><MapPin size={14}/> Live location available · updated {new Date(rider.currentLocation.updatedAt).toLocaleTimeString()}</p>
              )}
              {rider.phone && <a href={`tel:${rider.phone}`} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-forest"><Phone size={14}/> Contact rider</a>}
              <p className="mt-3 text-xs text-espresso/45">Live map view requires a configured map provider; location coordinates are shown when available.</p>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface p-5 sm:p-6">
            <h2 className="font-display text-3xl text-ink">Order summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              {tracking.items.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="flex justify-between gap-3">
                  <span className="text-espresso/70"><span className="font-semibold text-ink">{item.quantity}×</span> {item.name}</span>
                  <span className="font-medium text-ink">{formatGhs(item.lineTotalPesewas)}</span>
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

          <div className="surface p-5 sm:p-6">
            <h3 className="font-display text-2xl text-ink">{isPickup ? "Pickup" : "Delivery"}</h3>
            <p className="mt-2 text-sm text-espresso/70">
              {isPickup
                ? `${tracking.pickup?.location || "Bijou Caffe"}${tracking.pickup?.pickupTime ? ` · ${tracking.pickup.pickupTime}` : ""}`
                : [tracking.delivery?.address, tracking.delivery?.area, tracking.delivery?.city, tracking.delivery?.region].filter(Boolean).join(", ")}
            </p>
          </div>

          <div className="surface p-5 sm:p-6">
            <Link href="/menu" className="flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep">
              Explore the menu <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}