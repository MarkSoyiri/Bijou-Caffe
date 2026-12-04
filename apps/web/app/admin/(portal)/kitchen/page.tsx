"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { formatGhs } from "@/lib/format";

type OrderItem = { name: string; quantity: number; selections: { groupName: string; optionLabel: string }[]; specialInstructions: string | null };
type KitchenOrder = {
  id: string; reference: string; createdAt: string; orderStatus: string; fulfilmentType: string;
  customer: { fullName: string }; items: OrderItem[];
  statusHistory: { status: string; createdAt: string }[];
};

const COLUMNS: { key: string; label: string; statuses: string[] }[] = [
  { key: "new", label: "New Orders", statuses: ["AWAITING_CONFIRMATION", "CONFIRMED"] },
  { key: "preparing", label: "Preparing", statuses: ["PREPARING"] },
  { key: "ready", label: "Ready", statuses: ["READY_FOR_COLLECTION", "READY_FOR_PICKUP"] },
];

function elapsed(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(ms / 60000));
  return `${mins}m`;
}

export default function KitchenPage() {
  const { push } = useToast();
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    try {
      const data = await apiFetch<{ orders: KitchenOrder[] }>("/admin/kitchen/orders");
      setOrders(data.orders);
    } catch (e: any) {
      push(e?.message || "Failed to load kitchen orders", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  async function move(reference: string, status: string) {
    setBusy(reference + status);
    try {
      await apiFetch(`/admin/orders/${encodeURIComponent(reference)}/kitchen-status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (e: any) {
      push(e?.message || "Failed to update order", "error");
    } finally {
      setBusy(null);
    }
  }

  const grouped = useMemo(() => {
    const map: Record<string, KitchenOrder[]> = { new: [], preparing: [], ready: [] };
    for (const o of orders) {
      const col = COLUMNS.find(c => c.statuses.includes(o.orderStatus));
      if (col) map[col.key].push(o);
    }
    return map;
  }, [orders]);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Kitchen Display</p>
          <h1 className="mt-1 font-display text-4xl text-brand-black">Order Board</h1>
        </div>
        <div className="text-sm text-brand-black/80">Auto-refreshes every 15s</div>
      </div>

      {loading ? <p className="mt-8 text-sm text-brand-black/75">Loading kitchen orders...</p> : (
        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          {COLUMNS.map((col) => (
            <section key={col.key} className="rounded-2xl border border-black/10 bg-white p-4 min-h-[300px]">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-black/80">{col.label}</h2>
                <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold text-brand-black/80">{grouped[col.key].length}</span>
              </div>
              <div className="mt-4 space-y-3">
                {grouped[col.key].length === 0 && <p className="text-sm text-brand-black/75 py-8 text-center">No orders</p>}
                {grouped[col.key].map((o) => {
                  const mins = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000);
                  const delayed = mins >= 30;
                  const near = mins >= 20 && mins < 30;
                  return (
                    <article key={o.id} className={`rounded-xl border p-4 ${delayed ? "border-red-300 bg-red-50/40" : near ? "border-amber-300 bg-amber-50/40" : "border-black/10 bg-[#FCFCFB]"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-brand-black">{o.reference}</p>
                          <p className="text-xs text-brand-black/80">{o.customer.fullName} · {o.fulfilmentType}</p>
                        </div>
                        <div className={`text-xs font-semibold px-2 py-1 rounded-full ${delayed ? "bg-red-100 text-red-700" : near ? "bg-amber-100 text-amber-700" : "bg-black/5 text-brand-black/80"}`}>{elapsed(o.createdAt)}</div>
                      </div>
                      <div className="mt-3 space-y-2">
                        {o.items.map((item, idx) => (
                          <div key={idx} className="text-sm">
                            <div className="font-medium text-brand-black">{item.quantity}× {item.name}</div>
                            {item.selections?.length > 0 && <div className="text-xs text-brand-black/80">{item.selections.map(s => `${s.groupName}: ${s.optionLabel}`).join(", ")}</div>}
                            {item.specialInstructions && <div className="text-xs text-amber-700">Note: {item.specialInstructions}</div>}
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {col.key === "new" && (
                          <button disabled={busy !== null} onClick={() => move(o.reference, "PREPARING")} className="rounded-lg bg-brand-black px-3 py-2 text-xs font-semibold text-white hover:bg-accent disabled:opacity-50">Start Preparing</button>
                        )}
                        {col.key === "preparing" && (
                          <button disabled={busy !== null} onClick={() => move(o.reference, o.fulfilmentType === "PICKUP" ? "READY_FOR_COLLECTION" : "READY_FOR_PICKUP")} className="rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white hover:bg-accent-deep disabled:opacity-50">Mark Ready</button>
                        )}
                        {col.key === "ready" && (
                          <span className="text-xs font-semibold text-accent">Ready for handoff</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}