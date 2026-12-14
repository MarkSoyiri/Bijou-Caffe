"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, BellOff, CheckCircle2, ChefHat, Clock3, Loader2, Package, RefreshCw, Truck, UtensilsCrossed, Volume2, VolumeX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { getNotifySoundEnabled, installNotifyAudioUnlock, setNotifySoundEnabled } from "@/lib/notify-sound";

type OrderItem = {
  name: string;
  quantity: number;
  selections?: { groupName: string; optionLabel: string }[];
  specialInstructions?: string | null;
};
type OrderEstimate = {
  prepMinutesMin: number;
  prepMinutesMax: number;
  totalMinutesMin: number;
  totalMinutesMax: number;
  label: string;
  prepLabel: string;
};

type KitchenWorkload = {
  waitingCount: number;
  preparingCount: number;
  readyCount: number;
  activeCount: number;
  kitchenCapacity: number;
  status: "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH";
  estimatedPrepMinutesMin: number;
  estimatedPrepMinutesMax: number;
  estimatedPrepLabel: string;
};

type KitchenOrder = {
  id: string;
  reference: string;
  createdAt: string;
  orderStatus: string;
  fulfilmentType: string;
  customer?: { fullName?: string | null } | null;
  items: OrderItem[];
  statusHistory?: { status: string; createdAt: string }[];
  totalPesewas?: number;
  estimate?: OrderEstimate | null;
};

const COLUMNS = [
  { key: "new", label: "New orders", statuses: ["AWAITING_CONFIRMATION", "CONFIRMED"] },
  { key: "preparing", label: "Preparing", statuses: ["PREPARING"] },
  { key: "ready", label: "Ready for collection", statuses: ["READY_FOR_COLLECTION", "READY_FOR_PICKUP"] },
] as const;

type ColKey = (typeof COLUMNS)[number]["key"];

function minutesSince(iso: string, nowMs: number) {
  const ms = nowMs - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / 60000));
}

function elapsedLabel(mins: number) {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function urgency(mins: number): "normal" | "near" | "overdue" {
  // Preserve existing business rule: >=20 amber, >=30 red (elapsed prep wait).
  if (mins >= 30) return "overdue";
  if (mins >= 20) return "near";
  return "normal";
}

export default function KitchenPage() {
  const { push } = useToast();
  const searchParams = useSearchParams();
  const highlightRef = (searchParams.get("ref") || "").trim().toUpperCase();
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [workload, setWorkload] = useState<KitchenWorkload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  useEffect(() => { setNowMs(Date.now()); }, []);
  const [soundOn, setSoundOn] = useState<boolean>(() => getNotifySoundEnabled("kitchen"));
  const [newOrderFlash, setNewOrderFlash] = useState(0);
  const knownIdsRef = useRef<Set<string> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => { return () => { mountedRef.current = false; }; }, []);

  // Tick elapsed timers locally (no refetch).
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    setNotifySoundEnabled("kitchen", soundOn);
  }, [soundOn]);

  useEffect(() => installNotifyAudioUnlock(), []);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const data = await apiFetch<{ orders: KitchenOrder[]; workload?: KitchenWorkload | null }>("/admin/kitchen/orders");
      if (!mountedRef.current) return;
      const next = data.orders ?? [];
      setWorkload(data.workload ?? null);
      const nextIds = new Set(next.map((o) => o.id));

      // Detect genuinely new orders (not first load). Visual flash only here;
      // real-time notification bell handles sound/push to avoid duplicates.
      if (knownIdsRef.current) {
        const added = next.filter((o) => !knownIdsRef.current!.has(o.id));
        const addedNew = added.filter((o) => (COLUMNS[0].statuses as readonly string[]).includes(o.orderStatus));
        if (addedNew.length > 0) {
          setNewOrderFlash(Date.now());
        }
      }
      knownIdsRef.current = nextIds;

      setOrders(next);
      setLastUpdated(new Date());
      setError(null);
    } catch (e: any) {
      if (!mountedRef.current) return;
      const msg = e?.message || "Failed to load kitchen orders";
      setError(msg);
      // Keep existing board visible on refresh failure.
      if (loading) push(msg, "error");
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, [loading, push, soundOn]);

  useEffect(() => {
    void load(false);
    const t = window.setInterval(() => { void load(false); }, 15000);
    return () => window.clearInterval(t);
  }, [load]);

  async function move(reference: string, status: string) {
    const key = reference + status;
    setBusy(key);
    try {
      await apiFetch(`/admin/orders/${encodeURIComponent(reference)}/kitchen-status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load(false);
    } catch (e: any) {
      push(e?.message || "Failed to update order", "error");
    } finally {
      setBusy(null);
    }
  }

  const grouped = useMemo(() => {
    const map: Record<ColKey, KitchenOrder[]> = { new: [], preparing: [], ready: [] };
    for (const o of orders) {
      const col = COLUMNS.find((c) => (c.statuses as readonly string[]).includes(o.orderStatus));
      if (col) map[col.key].push(o);
    }
    // Oldest first for kitchen flow.
    (Object.keys(map) as ColKey[]).forEach((k) => map[k].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    return map;
  }, [orders]);

  const counts = {
    new: grouped.new.length,
    preparing: grouped.preparing.length,
    ready: grouped.ready.length,
    total: orders.length,
  };

  const hasNewFlash = newOrderFlash > 0 && Date.now() - newOrderFlash < 12000;

  useEffect(() => {
    if (!highlightRef || loading) return;
    const el = document.getElementById(`kitchen-order-${highlightRef}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightRef, loading, orders]);

  return (
    <div className="min-h-full bg-[#F6F6F3]">
      <div className="mx-auto max-w-[1800px] px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.08] pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#080808] text-[#7ACD5D]">
                <ChefHat size={18} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brand-black/45">Bijou Kitchen</p>
                <h1 className="font-display text-[1.75rem] leading-none tracking-[0.01em] text-brand-black sm:text-[2rem]">Kitchen Display</h1>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 font-medium text-brand-black/70">
                <span className={`inline-block h-1.5 w-1.5 rounded-full ${error ? "bg-red-500" : "bg-[#7ACD5D]"} ${!error ? "animate-pulse" : ""}`} />
                {error ? "Connection issue" : "Live board"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 font-medium text-brand-black/60">
                <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
                Auto-refresh 15s
              </span>
              {lastUpdated && (
                <span className="text-brand-black/45">
                  Updated {lastUpdated.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              )}
              {error && <span className="text-red-600">{error}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
                soundOn ? "border-[#7ACD5D]/30 bg-[#F2FAEE] text-[#3F6A33]" : "border-black/10 bg-white text-brand-black/65 hover:bg-black/[0.02]"
              }`}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute new order sound" : "Enable new order sound"}
              title={soundOn ? "Sound on for new orders" : "Sound off"}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span className="hidden sm:inline">{soundOn ? "Sound on" : "Sound off"}</span>
            </button>
            <button
              type="button"
              onClick={() => void load(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-2 text-[12px] font-semibold text-brand-black/75 hover:bg-black/[0.02]"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>
            <div className={`relative inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-semibold ${
              hasNewFlash ? "border-[#7ACD5D]/30 bg-[#F2FAEE] text-[#3F6A33]" : "border-black/10 bg-white text-brand-black/70"
            }`}>
              {hasNewFlash ? <Bell size={15} className="text-[#5a9a42]" /> : <BellOff size={15} className="text-brand-black/35" />}
              <span>{counts.new} new</span>
              {hasNewFlash && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#7ACD5D] ring-2 ring-[#F6F6F3]" />}
            </div>
          </div>
        </div>

        {/* Compact summary */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <SummaryStat label="New orders" value={counts.new} tone="cream" icon={<Package size={15} />} />
          <SummaryStat label="Preparing" value={counts.preparing} tone="amber" icon={<UtensilsCrossed size={15} />} />
          <SummaryStat label="Ready for collection" value={counts.ready} tone="green" icon={<CheckCircle2 size={15} />} />
          <SummaryStat label="Active orders" value={counts.total} tone="dark" icon={<ChefHat size={15} />} />
        </div>

        {workload && (
          <div className="mt-3 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-black/45">Kitchen workload</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    workload.status === "VERY_HIGH" ? "bg-red-50 text-red-700 ring-1 ring-red-200" :
                    workload.status === "HIGH" ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200" :
                    workload.status === "MODERATE" ? "bg-[#F5F8EF] text-[#5A6B2F] ring-1 ring-[#DCE6C8]" :
                    "bg-[#F2FAEE] text-[#3F6A33] ring-1 ring-[#D5E8C8]"
                  }`}>
                    {workload.status === "VERY_HIGH" ? "Very high" : workload.status === "HIGH" ? "High" : workload.status === "MODERATE" ? "Moderate" : "Low"}
                  </span>
                  <span className="text-[12px] text-brand-black/65">
                    Est. prep for next order: <span className="font-semibold text-brand-black">{workload.estimatedPrepLabel}</span>
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-brand-black/60">
                <span><span className="font-semibold text-brand-black">{workload.waitingCount}</span> waiting</span>
                <span><span className="font-semibold text-brand-black">{workload.preparingCount}</span> preparing</span>
                <span><span className="font-semibold text-brand-black">{workload.readyCount}</span> ready</span>
                <span><span className="font-semibold text-brand-black">{workload.activeCount}</span> active load</span>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-4 xl:grid-cols-3">
            {[0,1,2].map((i) => (
              <div key={i} className="rounded-2xl border border-black/10 bg-white p-4">
                <div className="h-4 w-28 animate-pulse rounded bg-black/10" />
                <div className="mt-4 space-y-3">
                  <div className="h-40 animate-pulse rounded-xl bg-black/[0.04]" />
                  <div className="h-40 animate-pulse rounded-xl bg-black/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            {COLUMNS.map((col) => {
              const list = grouped[col.key];
              return (
                <section key={col.key} className="flex min-h-[320px] min-w-0 flex-col rounded-2xl border border-black/10 bg-white/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between gap-3 border-b border-black/[0.07] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-block h-2 w-2 rounded-full ${
                        col.key === "new" ? "bg-[#D8A34A]" : col.key === "preparing" ? "bg-[#7ACD5D]" : "bg-[#4C8B3F]"
                      }`} />
                      <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-brand-black/75">{col.label}</h2>
                    </div>
                    <span className="inline-flex min-w-[28px] items-center justify-center rounded-full bg-black/[0.05] px-2 py-1 text-[11px] font-semibold tabular-nums text-brand-black/70">
                      {list.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-3 p-3 sm:p-4">
                    {list.length === 0 ? (
                      <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-[#FAFAF8] px-4 py-8 text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.04] text-brand-black/30">
                          {col.key === "ready" ? <CheckCircle2 size={18} /> : <ChefHat size={18} />}
                        </div>
                        <p className="mt-3 text-sm font-medium text-brand-black/55">
                          {col.key === "new" ? "No new orders" : col.key === "preparing" ? "Nothing in preparation" : "No orders ready"}
                        </p>
                        <p className="mt-1 text-[11px] text-brand-black/35">
                          {col.key === "new" ? "New paid orders will appear here automatically." : col.key === "preparing" ? "Start an order when prep begins." : "Ready orders will wait here for handoff."}
                        </p>
                      </div>
                    ) : (
                      list.map((o) => {
                        const mins = minutesSince(o.createdAt, nowMs);
                        const level = urgency(mins);
                        const isPickup = o.fulfilmentType === "PICKUP";
                        const actionStatus = col.key === "new"
                          ? "PREPARING"
                          : col.key === "preparing"
                            ? (isPickup ? "READY_FOR_COLLECTION" : "READY_FOR_PICKUP")
                            : null;
                        const actionLabel = col.key === "new" ? "Start preparing" : col.key === "preparing" ? "Mark ready" : null;
                        const isBusy = !!actionStatus && busy === (o.reference + actionStatus);

                        return (
                          <article
                            key={o.id}
                            id={`kitchen-order-${o.reference}`}
                            className={`rounded-xl border p-3.5 sm:p-4 transition-colors ${
                              highlightRef && o.reference.toUpperCase() === highlightRef
                                ? "border-[#7ACD5D] bg-[#F4FAF1] ring-2 ring-[#7ACD5D]/20"
                                : level === "overdue"
                                  ? "border-red-200 bg-[#FFF8F7]"
                                  : level === "near"
                                    ? "border-amber-200 bg-[#FFFBF2]"
                                    : "border-black/10 bg-[#FCFCFA]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-[15px] font-semibold tracking-[0.01em] text-brand-black">{o.reference}</p>
                                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                                    isPickup ? "bg-[#F3EEE6] text-[#6B5A45]" : "bg-[#EEF6EA] text-[#44683A]"
                                  }`}>
                                    {isPickup ? <Package size={10} /> : <Truck size={10} />}
                                    {isPickup ? "Pickup" : "Delivery"}
                                  </span>
                                </div>
                                <p className="mt-1 truncate text-[12px] text-brand-black/60">{o.customer?.fullName || "Customer"}</p>
                                {o.estimate ? (
                                  <p className="mt-1 text-[11px] text-brand-black/55">
                                    Est. prep: <span className="font-semibold text-brand-black/75">{o.estimate.prepLabel}</span>
                                  </p>
                                ) : null}
                              </div>

                              <div className={`shrink-0 rounded-lg px-2.5 py-1.5 text-right ${
                                level === "overdue" ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                                : level === "near" ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                                : "bg-[#F3F6F1] text-[#4E6A43] ring-1 ring-[#DCE8D6]"
                              }`}>
                                <div className="flex items-center justify-end gap-1 text-[13px] font-bold tabular-nums">
                                  <Clock3 size={13} />
                                  <span>{elapsedLabel(mins)}</span>
                                </div>
                                <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] opacity-80">
                                  {level === "overdue" ? "Overdue" : level === "near" ? "Due soon" : "Elapsed"}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 space-y-2.5 border-t border-black/[0.06] pt-3">
                              {o.items.map((item, idx) => (
                                <div key={idx} className="text-sm">
                                  <div className="flex items-start gap-2">
                                    <span className="mt-0.5 inline-flex min-w-[22px] items-center justify-center rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-brand-black">
                                      {item.quantity}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-medium leading-5 text-brand-black">{item.name}</p>
                                      {item.selections && item.selections.length > 0 && (
                                        <div className="mt-1 flex flex-wrap gap-1">
                                          {item.selections.map((s, si) => (
                                            <span key={si} className="inline-flex items-center rounded-md bg-[#F4F1EC] px-1.5 py-0.5 text-[10px] font-medium text-brand-black/70">
                                              {s.groupName}: {s.optionLabel}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      {item.specialInstructions ? (
                                        <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] leading-5 text-amber-900">
                                          <span className="font-semibold">Note:</span> {item.specialInstructions}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-black/[0.06] pt-3">
                              <p className="text-[10px] text-brand-black/35">
                                Placed {new Date(o.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                              </p>
                              {actionStatus && actionLabel ? (
                                <button
                                  type="button"
                                  disabled={busy !== null}
                                  onClick={() => void move(o.reference, actionStatus)}
                                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${
                                    col.key === "new"
                                      ? "bg-[#080808] text-white hover:bg-[#222]"
                                      : "bg-[#7ACD5D] text-[#0A1408] hover:bg-[#8AD96E]"
                                  }`}
                                >
                                  {isBusy ? <Loader2 size={14} className="animate-spin" /> : null}
                                  {actionLabel}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2FAEE] px-2.5 py-1.5 text-[11px] font-semibold text-[#3F6A33] ring-1 ring-[#7ACD5D]/20">
                                  <CheckCircle2 size={13} />
                                  Ready for handoff
                                </span>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryStat({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number;
  tone: "cream" | "amber" | "green" | "dark";
  icon: import("react").ReactNode;
}) {
  const toneCls =
    tone === "dark"
      ? "bg-[#141414] text-white border-[#141414]"
      : tone === "green"
        ? "bg-[#F3F9F0] text-brand-black border-[#DCEAD6]"
        : tone === "amber"
          ? "bg-[#FFF9EF] text-brand-black border-[#F0E3C8]"
          : "bg-white text-brand-black border-black/10";
  const iconCls =
    tone === "dark" ? "bg-white/10 text-[#7ACD5D]" : tone === "green" ? "bg-[#E8F3E2] text-[#4E7A3F]" : tone === "amber" ? "bg-[#F8EED8] text-[#A0681E]" : "bg-black/[0.04] text-brand-black/55";

  return (
    <div className={`rounded-xl border px-3.5 py-3 ${toneCls}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${tone === "dark" ? "text-white/55" : "text-brand-black/45"}`}>{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums leading-none">{value}</p>
        </div>
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${iconCls}`}>{icon}</span>
      </div>
    </div>
  );
}
