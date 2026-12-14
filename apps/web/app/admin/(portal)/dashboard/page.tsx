"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Banknote, Clock3, ShoppingBag, TrendingUp, Wallet, PackageCheck, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { AdminPage, Panel, StatCard, Badge, statusTone, EmptyState } from "@/components/admin/admin-ui";

type DashboardData = {
  stats: {
    totalOrders: number; todaysOrders: number; activeOrders: number; completedOrders: number; cancelledOrders: number;
    pendingPayments: number; todaysRevenuePesewas: number; averageOrderValuePesewas: number; kitchenActiveOrders: number;
  };
  recentOrders: any[];
  popularItems: { name: string; quantity: number; revenuePesewas: number }[];
  statusDistribution: { status: string; count: number }[];
  dailyRevenue: { date: string; revenuePesewas: number }[];
  dailyOrders: { date: string; count: number }[];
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

function formatDayLabel(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

function shortDate(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function AdminDashboardPage() {
  const { push } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [finance, setFinance] = useState<any>(null);
  const [workload, setWorkload] = useState<KitchenWorkload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<DashboardData>("/admin/dashboard"),
      apiFetch<any>("/admin/finance/overview?range=today").catch(() => null),
      apiFetch<{ workload: KitchenWorkload }>("/admin/kitchen/workload").catch(() => null),
    ])
      .then(([d, f, w]) => { setData(d); setFinance(f); setWorkload((w as any)?.workload ?? null); })
      .catch((e: any) => push(e?.message || "Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, [push]);

  const maxRev = useMemo(() => Math.max(1, ...(data?.dailyRevenue.map((d) => d.revenuePesewas) ?? [1])), [data]);
  const maxOrders = useMemo(() => Math.max(1, ...(data?.dailyOrders.map((d) => d.count) ?? [1])), [data]);
  const totalStatus = useMemo(() => Math.max(1, (data?.statusDistribution ?? []).reduce((a, b) => a + b.count, 0)), [data]);

  if (loading) {
    return (
      <AdminPage title="Overview" description="A snapshot of Bijou Caffe operations.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl border border-black/[0.06] bg-white" />)}</div>
        <div className="grid gap-5 xl:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl border border-black/[0.06] bg-white" />)}</div>
      </AdminPage>
    );
  }

  if (!data) return <AdminPage title="Overview"><EmptyState title="No dashboard data" description="We couldn't load dashboard metrics right now." /></AdminPage>;

  const s = data.stats;

  return (
    <AdminPage
      eyebrow="Operations"
      title="Overview"
      description="Track orders, revenue, and day-to-day performance across Bijou Caffe."
      actions={
        <>
          <Link href="/admin/orders" className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2 text-[13px] font-semibold text-brand-black hover:bg-black/[0.02]">View orders <ArrowUpRight size={14} /></Link>
          <Link href="/admin/reservations" className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#111111] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#2a2a2a]">Reservations</Link>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's revenue" value={formatGhs(s.todaysRevenuePesewas)} hint="Recorded paid revenue today" icon={<Banknote size={18} />} tone="dark" />
        <StatCard label="Today's orders" value={s.todaysOrders} hint="Orders placed today" icon={<ShoppingBag size={18} />} />
        <StatCard label="Active orders" value={s.activeOrders} hint="Currently in progress" icon={<Clock3 size={18} />} tone="green" />
        <StatCard label="Completed orders" value={s.completedOrders} hint="Successfully fulfilled" icon={<PackageCheck size={18} />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending payments" value={s.pendingPayments} hint="Awaiting payment confirmation" icon={<Wallet size={18} />} />
        <StatCard label="Average order value" value={formatGhs(s.averageOrderValuePesewas)} hint="Across recorded orders" icon={<TrendingUp size={18} />} />
        <StatCard label="Cancelled orders" value={s.cancelledOrders} hint="Cancelled or failed" icon={<AlertCircle size={18} />} />
        <StatCard label="Needs attention" value={s.activeOrders + s.pendingPayments} hint="Active orders + pending payments" icon={<Clock3 size={18} />} />
      </div>

      {workload && (
        <Panel title="Kitchen workload" description="Live preparation workload used for automatic order time estimates.">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={workload.status === "VERY_HIGH" ? "red" : workload.status === "HIGH" ? "amber" : workload.status === "MODERATE" ? "neutral" : "green"}>
                {workload.status === "VERY_HIGH" ? "Very high" : workload.status === "HIGH" ? "High" : workload.status === "MODERATE" ? "Moderate" : "Low"} workload
              </Badge>
              <span className="text-[13px] text-brand-black/65">
                Current prep estimate: <span className="font-semibold text-brand-black">{workload.estimatedPrepLabel}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-brand-black/60">
              <span><span className="font-semibold text-brand-black">{workload.waitingCount}</span> waiting</span>
              <span><span className="font-semibold text-brand-black">{workload.preparingCount}</span> preparing</span>
              <span><span className="font-semibold text-brand-black">{workload.readyCount}</span> ready</span>
              <span><span className="font-semibold text-brand-black">{workload.activeCount}</span> active load</span>
            </div>
          </div>
        </Panel>
      )}

      {finance?.overview && (
        <Panel title="Financial snapshot" description="Today's finance summary from real payment and refund records." actions={<Link href="/admin/finance" className="text-[13px] font-semibold text-[#4D8A39] hover:text-[#3E722D]">Open finance</Link>}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-[#F7F7F4] px-4 py-4"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-black/40">Today's refunds</p><p className="mt-2 font-display text-2xl text-brand-black">{formatGhs(finance.overview.refundTotalsPesewas)}</p></div>
            <div className="rounded-xl bg-[#F3F9F0] px-4 py-4"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-black/40">Net revenue</p><p className="mt-2 font-display text-2xl text-brand-black">{formatGhs(finance.overview.netRevenuePesewas)}</p></div>
            <div className="rounded-xl bg-[#F7F7F4] px-4 py-4"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-black/40">Recorded discounts</p><p className="mt-2 font-display text-2xl text-brand-black">{formatGhs(finance.overview.discountsGrantedPesewas)}</p></div>
          </div>
        </Panel>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Revenue trend" description="Daily paid revenue over the recent period.">
          {data.dailyRevenue.length === 0 ? <EmptyState title="No revenue data yet" description="Revenue will appear here once paid orders are recorded." /> : (
            <div className="space-y-4">
              <div className="flex h-56 items-end gap-2 sm:gap-3">
                {data.dailyRevenue.map((d) => {
                  const h = Math.max(6, (d.revenuePesewas / maxRev) * 100);
                  return (
                    <div key={d.date} className="group flex min-w-0 flex-1 flex-col items-center gap-2">
                      <div className="relative flex h-44 w-full items-end rounded-t-lg bg-[#F3F3EF] px-1 sm:px-2">
                        <div className="w-full rounded-t-md bg-[#7ACD5D] transition-all group-hover:bg-[#68BA4C]" style={{ height: `${h}%` }} title={`${d.date}: ${formatGhs(d.revenuePesewas)}`} />
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] font-medium text-brand-black/55">{formatDayLabel(d.date)}</p>
                        <p className="mt-0.5 hidden text-[10px] text-brand-black/35 sm:block">{formatGhs(d.revenuePesewas)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-brand-black/45">
                <span>Highest day: {formatGhs(maxRev)}</span>
                <span>Total shown: {formatGhs(data.dailyRevenue.reduce((a, b) => a + b.revenuePesewas, 0))}</span>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Order status" description="Current distribution across order states.">
          {data.statusDistribution.length === 0 ? <EmptyState title="No orders yet" /> : (
            <div className="space-y-3">
              {data.statusDistribution.map((row) => (
                <div key={row.status}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[12px]">
                    <span className="truncate text-brand-black/65">{row.status.replaceAll("_", " ")}</span>
                    <span className="font-semibold tabular-nums text-brand-black">{row.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/[0.05]">
                    <div className="h-1.5 rounded-full bg-[#8C8C84]" style={{ width: `${Math.max(4, (row.count / totalStatus) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Popular items" description="Top-selling items from paid orders.">
          {data.popularItems.length === 0 ? <EmptyState title="No paid order data yet" /> : (
            <div className="divide-y divide-black/[0.06]">
              {data.popularItems.map((item, idx) => {
                const pct = (item.quantity / Math.max(1, data.popularItems[0].quantity)) * 100;
                return (
                  <div key={item.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F4F4EF] text-[11px] font-semibold text-brand-black/55">{idx + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-[13px] font-medium text-brand-black">{item.name}</p>
                        <p className="shrink-0 text-[12px] text-brand-black/50">{item.quantity} sold</p>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3">
                        <div className="h-1.5 flex-1 rounded-full bg-black/[0.05]"><div className="h-1.5 rounded-full bg-[#7ACD5D]" style={{ width: `${pct}%` }} /></div>
                        <span className="text-[11px] font-medium text-brand-black/55">{formatGhs(item.revenuePesewas)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Recent orders" description="Latest order activity." actions={<Link href="/admin/orders" className="text-[13px] font-semibold text-[#4D8A39] hover:text-[#3E722D]">View all</Link>}>
          {data.recentOrders.length === 0 ? <EmptyState title="No orders yet" /> : (
            <div className="divide-y divide-black/[0.06]">
              {data.recentOrders.map((o: any) => (
                <div key={o.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[13px] font-semibold text-brand-black">{o.reference}</p>
                      <Badge tone={statusTone(String(o.orderStatus || ""))}>{String(o.orderStatus || "").replaceAll("_", " ")}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-brand-black/45">{o.customer?.fullName || "Customer"}{o.createdAt ? ` · ${shortDate(o.createdAt)}` : ""}</p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold tabular-nums text-brand-black">{formatGhs(o.totalPesewas)}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {data.dailyOrders.length > 0 && (
        <Panel title="Order volume" description="Daily order count over the recent period.">
          <div className="flex h-40 items-end gap-2 sm:gap-3">
            {data.dailyOrders.map((d) => {
              const h = Math.max(6, (d.count / maxOrders) * 100);
              return (
                <div key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="relative flex h-28 w-full items-end rounded-t-lg bg-[#F3F3EF] px-1 sm:px-2">
                    <div className="w-full rounded-t-md bg-[#1A1A1A]" style={{ height: `${h}%` }} title={`${d.date}: ${d.count} orders`} />
                  </div>
                  <p className="text-[10px] font-medium text-brand-black/55">{formatDayLabel(d.date)}</p>
                </div>
              );
            })}
          </div>
        </Panel>
      )}
    </AdminPage>
  );
}
