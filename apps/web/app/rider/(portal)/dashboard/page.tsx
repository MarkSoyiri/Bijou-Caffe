"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, MapPin, Package, Phone, Route, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { DashboardSkeleton, DeliveryProgress, EmptyState, StatCard, StatusBadge, isToday } from "@/components/rider/rider-ui";

type RiderMe = {
  availability: string;
  approvalStatus: string;
  accountStatus: string;
  user?: { fullName?: string | null };
};

type Delivery = {
  id: string;
  orderReference: string;
  status: string;
  assignedAt?: string | null;
  deliveredAt?: string | null;
  failedAt?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  dropoffLocation?: { address?: string | null } | null;
  order?: {
    totalPesewas?: number;
    customer?: { fullName?: string | null; phone?: string | null } | null;
    delivery?: { address?: string | null; instructions?: string | null } | null;
    items?: Array<{ name: string; quantity: number }>;
  } | null;
};

const ACTIVE_STATUSES = new Set(["ASSIGNED", "ACCEPTED", "RIDER_ARRIVED", "COLLECTED", "OUT_FOR_DELIVERY"]);
const TERMINAL_STATUSES = new Set(["DELIVERED", "FAILED", "CANCELLED"]);

function firstName(name?: string | null) {
  if (!name) return "Rider";
  return name.trim().split(/\s+/)[0] || "Rider";
}

export default function RiderDashboardPage() {
  const { push } = useToast();
  const [rider, setRider] = useState<RiderMe | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [meRes, delRes] = await Promise.all([
        apiFetch<{ rider: RiderMe }>("/rider/me"),
        apiFetch<{ deliveries: Delivery[] }>("/rider/deliveries"),
      ]);
      setRider(meRes.rider);
      setDeliveries(Array.isArray(delRes.deliveries) ? delRes.deliveries : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load dashboard");
      if (silent) push(e?.message || "Failed to refresh", "error");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => { void load(true); }, 20000);
    const onRefresh = () => { void load(true); };
    window.addEventListener("rider:profile-refresh", onRefresh as EventListener);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("rider:profile-refresh", onRefresh as EventListener);
    };
  }, [load]);

  const stats = useMemo(() => {
    const todayDeliveries = deliveries.filter((d) => isToday(d.assignedAt || d.createdAt || d.updatedAt));
    const completedToday = deliveries.filter((d) => d.status === "DELIVERED" && isToday(d.deliveredAt || d.updatedAt));
    const pendingAssignments = deliveries.filter((d) => d.status === "ASSIGNED");
    const active = deliveries.filter((d) => ACTIVE_STATUSES.has(d.status));
    return {
      today: todayDeliveries.length,
      completedToday: completedToday.length,
      pending: pendingAssignments.length,
      active: active.length,
    };
  }, [deliveries]);

  const activeDeliveries = useMemo(
    () =>
      deliveries
        .filter((d) => ACTIVE_STATUSES.has(d.status))
        .sort((a, b) => {
          const ap = a.status === "ASSIGNED" ? 0 : 1;
          const bp = b.status === "ASSIGNED" ? 0 : 1;
          if (ap !== bp) return ap - bp;
          return +new Date(b.updatedAt || b.createdAt || 0) - +new Date(a.updatedAt || a.createdAt || 0);
        }),
    [deliveries],
  );

  const nextDelivery = activeDeliveries[0] || null;

  async function act(key: string, fn: () => Promise<any>, success = "Delivery updated") {
    setBusy(key);
    try {
      await fn();
      push(success, "success");
      await load(true);
      window.dispatchEvent(new CustomEvent("rider:profile-refresh"));
    } catch (e: any) {
      push(e?.message || "Action failed", "error");
    } finally {
      setBusy(null);
    }
  }

  async function accept(id: string) {
    await act(`${id}:accept`, () => apiFetch(`/rider/deliveries/${id}/accept`, { method: "POST" }), "Assignment accepted");
  }
  async function reject(id: string) {
    const reason = window.prompt("Reason for rejection (optional)") || "";
    await act(`${id}:reject`, () => apiFetch(`/rider/deliveries/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }), "Assignment rejected");
  }

  if (loading) return <DashboardSkeleton />;

  if (error && !rider) {
    return (
      <div className="rounded-3xl border border-red-100 bg-red-50/60 p-6">
        <p className="font-display text-2xl text-brand-black">Could not load dashboard</p>
        <p className="mt-2 text-sm text-brand-black/60">{error}</p>
        <button onClick={() => void load()} className="mt-4 inline-flex items-center rounded-full bg-brand-black px-5 py-2.5 text-sm font-semibold text-white">Try again</button>
      </div>
    );
  }

  const approvalBlocked = rider?.approvalStatus !== "APPROVED";
  const inactive = rider?.accountStatus && rider.accountStatus !== "ACTIVE";
  const offline = rider?.availability !== "AVAILABLE";

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[28px] bg-[#0D0D0D] p-5 text-white shadow-[0_20px_60px_-30px_rgba(8,8,8,0.55)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#7ACD5D]">Rider dashboard</p>
            <h1 className="mt-3 font-display text-[2.2rem] leading-[0.95] tracking-[0.01em] sm:text-[2.8rem]">
              Good to see you, <span className="text-[#DCEFD5]">{firstName(rider?.user?.fullName)}</span>.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
              {approvalBlocked
                ? "Your account is pending approval. You’ll be able to go online once an administrator approves it."
                : inactive
                ? "Your account is currently not active. Please contact an administrator."
                : offline
                ? "You’re offline. Go online when you’re ready to receive deliveries."
                : stats.pending > 0
                ? `You have ${stats.pending} new assignment${stats.pending === 1 ? "" : "s"} waiting.`
                : "You’re online and ready for the next delivery."}
            </p>
          </div>
          <div className="hidden shrink-0 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 sm:block">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/40">Status</p>
            <div className="mt-2 flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${rider?.availability === "AVAILABLE" ? "bg-[#7ACD5D]" : "bg-white/25"}`} />
              <span className="text-sm font-medium text-white/85">{rider?.availability === "AVAILABLE" ? "Online" : "Offline"}</span>
            </div>
            <p className="mt-1 text-[11px] text-white/40">Approval: {rider?.approvalStatus?.toLowerCase() || "—"}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Today</p>
            <p className="mt-2 font-display text-3xl leading-none text-white">{stats.today}</p>
            <p className="mt-1.5 text-[11px] text-white/45">deliveries</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Completed</p>
            <p className="mt-2 font-display text-3xl leading-none text-white">{stats.completedToday}</p>
            <p className="mt-1.5 text-[11px] text-white/45">today</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Pending</p>
            <p className="mt-2 font-display text-3xl leading-none text-[#CFECC2]">{stats.pending}</p>
            <p className="mt-1.5 text-[11px] text-white/45">assignments</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Active</p>
            <p className="mt-2 font-display text-3xl leading-none text-white">{stats.active}</p>
            <p className="mt-1.5 text-[11px] text-white/45">in progress</p>
          </div>
        </div>
      </section>

      {(approvalBlocked || inactive) && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">{inactive ? "Account inactive" : "Approval required"}</p>
          <p className="mt-1 text-amber-800/80">
            {inactive
              ? "Your rider account is not active. Contact Bijou support/admin for assistance."
              : "An administrator must approve your rider account before you can go online and accept deliveries."}
          </p>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Today's deliveries" value={stats.today} sub="Assigned today" icon={<Package size={18} />} />
        <StatCard label="Completed today" value={stats.completedToday} sub="Delivered successfully" icon={<CheckCircle2 size={18} />} />
        <StatCard label="Pending assignments" value={stats.pending} sub="Need your response" icon={<Clock3 size={18} />} />
        <StatCard label="Active deliveries" value={stats.active} sub="Currently on your list" icon={<Route size={18} />} />
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">Active deliveries</p>
            <h2 className="mt-1 font-display text-3xl tracking-[0.01em] text-brand-black">What needs your attention</h2>
          </div>
          <Link href="/rider/deliveries" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4D8A39] hover:text-[#3E722D]">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {!nextDelivery ? (
          <EmptyState
            title="No active deliveries"
            message={rider?.availability === "AVAILABLE" ? "You're online. New assignments will appear here when they’re ready." : "Go online to receive new delivery assignments."}
            icon={<Package size={22} />}
          />
        ) : (
          <div className="space-y-3">
            {activeDeliveries.slice(0, 2).map((d) => {
              const order = d.order;
              const customer = order?.customer;
              const address = d.dropoffLocation?.address || order?.delivery?.address || "Address unavailable";
              const instructions = order?.delivery?.instructions;
              return (
                <article key={d.id} className="rounded-3xl border border-black/[0.07] bg-white p-4 shadow-[0_1px_2px_rgba(8,8,8,0.03)] sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-brand-black/35">{d.orderReference}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge status={d.status} />
                        <span className="text-sm font-semibold text-brand-black">{formatGhs(order?.totalPesewas || 0)}</span>
                      </div>
                    </div>
                    <Link href="/rider/deliveries" className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11px] font-semibold text-brand-black/70 hover:bg-black/[0.02]">
                      Open <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="mt-4">
                    <DeliveryProgress status={d.status} />
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Customer</p>
                      <p className="mt-1 text-sm font-medium text-brand-black">{customer?.fullName || "Customer"}</p>
                      {customer?.phone ? (
                        <a href={`tel:${customer.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#4D8A39] hover:underline">
                          <Phone size={13} /> {customer.phone}
                        </a>
                      ) : <p className="mt-1 text-sm text-brand-black/40">No phone number</p>}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Drop-off</p>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-brand-black/75">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-brand-black/35" />
                        <span className="min-w-0 break-words">{address}</span>
                      </p>
                    </div>
                  </div>

                  {instructions ? (
                    <div className="mt-3 rounded-2xl bg-[#F7F8F6] px-3.5 py-3 text-sm text-brand-black/70">
                      <span className="font-medium text-brand-black/80">Instruction: </span>{instructions}
                    </div>
                  ) : null}

                  {d.status === "ASSIGNED" && (
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button
                        onClick={() => void accept(d.id)}
                        disabled={busy === `${d.id}:accept` || busy === `${d.id}:reject`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#7ACD5D] px-5 py-2.5 text-sm font-semibold text-[#0A1408] transition hover:bg-[#8AD96E] disabled:opacity-50"
                      >
                        {busy === `${d.id}:accept` ? "Accepting..." : "Accept delivery"}
                      </button>
                      <button
                        onClick={() => void reject(d.id)}
                        disabled={busy === `${d.id}:accept` || busy === `${d.id}:reject`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-brand-black/75 transition hover:bg-black/[0.02] disabled:opacity-50"
                      >
                        {busy === `${d.id}:reject` ? "Rejecting..." : "Reject"}
                      </button>
                    </div>
                  )}

                  {d.status !== "ASSIGNED" && (
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/[0.06] pt-3">
                      <p className="text-[12px] text-brand-black/45">
                        {(order?.items || []).length} item{(order?.items || []).length === 1 ? "" : "s"} • {formatGhs(order?.totalPesewas || 0)}
                      </p>
                      <Link href="/rider/deliveries" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4D8A39]">
                        Manage delivery <ArrowRight size={13} />
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-black/[0.06] bg-white px-4 py-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]">
            <Wallet size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-black">Keep your status up to date</p>
            <p className="mt-1 text-[13px] leading-6 text-brand-black/55">
              Use the <span className="font-medium text-brand-black/75">Online</span> toggle in the header when you&apos;re ready for deliveries. Your progress updates keep customers and the Bijou team informed.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
