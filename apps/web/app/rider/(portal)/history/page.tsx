"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, ChevronDown, MapPin, Package, Phone, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { EmptyState, ListSkeleton, StatusBadge, relativeDay } from "@/components/rider/rider-ui";

type Delivery = {
  id: string;
  orderReference: string;
  status: string;
  deliveredAt?: string | null;
  failedAt?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  failureReason?: string | null;
  dropoffLocation?: { address?: string | null } | null;
  order?: {
    totalPesewas?: number;
    customer?: { fullName?: string | null; phone?: string | null } | null;
    delivery?: { address?: string | null; instructions?: string | null } | null;
    items?: Array<{ name: string; quantity: number }>;
  } | null;
};

const HISTORY_STATUSES = new Set(["DELIVERED", "FAILED", "CANCELLED"]);

export default function RiderHistoryPage() {
  const { push } = useToast();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await apiFetch<{ deliveries: Delivery[] }>("/rider/deliveries");
      const all = Array.isArray(d.deliveries) ? d.deliveries : [];
      setDeliveries(all.filter((x) => HISTORY_STATUSES.has(x.status)));
    } catch (e: any) {
      const msg = e?.message || "Failed to load delivery history";
      setError(msg);
      push(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => { void load(); }, [load]);

  const sorted = useMemo(
    () => [...deliveries].sort((a, b) => +new Date(b.deliveredAt || b.failedAt || b.updatedAt || b.createdAt || 0) - +new Date(a.deliveredAt || a.failedAt || a.updatedAt || a.createdAt || 0)),
    [deliveries],
  );

  const totals = useMemo(() => {
    const delivered = sorted.filter((d) => d.status === "DELIVERED").length;
    const failed = sorted.filter((d) => d.status === "FAILED").length;
    return { delivered, failed, total: sorted.length };
  }, [sorted]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">History</p>
          <h1 className="mt-1 font-display text-4xl tracking-[0.01em] text-brand-black">Delivery history</h1>
          <p className="mt-2 text-sm text-brand-black/55">Review completed and past deliveries.</p>
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex min-h-[42px] w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-[13px] font-semibold text-brand-black/75 hover:bg-black/[0.02] disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {!loading && sorted.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-black/[0.07] bg-white p-4">
            <p className="text-[11px] font-medium text-brand-black/45">Total</p>
            <p className="mt-2 font-display text-3xl leading-none text-brand-black">{totals.total}</p>
          </div>
          <div className="rounded-2xl border border-black/[0.07] bg-white p-4">
            <p className="text-[11px] font-medium text-brand-black/45">Delivered</p>
            <p className="mt-2 font-display text-3xl leading-none text-[#3F7A2D]">{totals.delivered}</p>
          </div>
          <div className="rounded-2xl border border-black/[0.07] bg-white p-4">
            <p className="text-[11px] font-medium text-brand-black/45">Failed</p>
            <p className="mt-2 font-display text-3xl leading-none text-brand-black/70">{totals.failed}</p>
          </div>
        </div>
      )}

      {error && !loading && sorted.length === 0 ? (
        <div className="rounded-3xl border border-red-100 bg-red-50/60 p-6">
          <p className="font-display text-2xl text-brand-black">Could not load history</p>
          <p className="mt-2 text-sm text-brand-black/60">{error}</p>
          <button onClick={() => void load()} className="mt-4 inline-flex items-center rounded-full bg-brand-black px-5 py-2.5 text-sm font-semibold text-white">Try again</button>
        </div>
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : sorted.length === 0 ? (
        <EmptyState
          title="No delivery history yet"
          message="Completed and failed deliveries will appear here after you finish them."
          icon={<Package size={22} />}
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((d) => {
            const order = d.order;
            const when = relativeDay(d.deliveredAt || d.failedAt || d.updatedAt || d.createdAt);
            const address = d.dropoffLocation?.address || order?.delivery?.address || "Address unavailable";
            const isOpen = openId === d.id;
            return (
              <article key={d.id} className="rounded-3xl border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(8,8,8,0.03)]">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : d.id)}
                  className="flex w-full items-start justify-between gap-4 p-4 text-left sm:p-5"
                  aria-expanded={isOpen}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-black/35">{d.orderReference}</p>
                      <StatusBadge status={d.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-brand-black/55">
                      <span className="inline-flex items-center gap-1.5"><Calendar size={13} className="text-brand-black/35" />{when}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-brand-black/35" /><span className="truncate max-w-[220px] sm:max-w-[360px]">{address}</span></span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <p className="font-display text-2xl leading-none tracking-[0.01em] text-brand-black">{formatGhs(order?.totalPesewas || 0)}</p>
                    <ChevronDown size={18} className={`text-brand-black/35 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-black/[0.06] px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Customer</p>
                        <p className="mt-1.5 text-sm font-medium text-brand-black">{order?.customer?.fullName || "Customer"}</p>
                        {order?.customer?.phone ? (
                          <a href={`tel:${order.customer.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#4D8A39] hover:underline">
                            <Phone size={13} /> {order.customer.phone}
                          </a>
                        ) : <p className="mt-1 text-sm text-brand-black/40">No phone number</p>}
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Drop-off address</p>
                        <p className="mt-1.5 text-sm leading-6 text-brand-black/75">{address}</p>
                      </div>
                    </div>

                    {order?.delivery?.instructions ? (
                      <div className="mt-4 rounded-2xl bg-[#F7F8F6] px-3.5 py-3 text-sm text-brand-black/70">
                        <span className="font-medium text-brand-black/80">Instruction: </span>{order.delivery.instructions}
                      </div>
                    ) : null}

                    {d.failureReason ? (
                      <div className="mt-4 rounded-2xl border border-red-100 bg-red-50/60 px-3.5 py-3 text-sm text-red-800">
                        <span className="font-medium">Failure reason: </span>{d.failureReason}
                      </div>
                    ) : null}

                    <div className="mt-4">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Items</p>
                      <ul className="mt-2 space-y-2">
                        {(order?.items || []).length === 0 ? (
                          <li className="text-sm text-brand-black/45">No items available.</li>
                        ) : (
                          (order?.items || []).map((it, idx) => (
                            <li key={`${it.name}-${idx}`} className="flex items-baseline justify-between gap-3 text-sm">
                              <span className="text-brand-black/75">{it.name}</span>
                              <span className="shrink-0 font-medium text-brand-black/50">x{it.quantity}</span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
