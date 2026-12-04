"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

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

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">{label}</p>
      <p className="mt-3 font-display text-3xl text-brand-black">{value}</p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { push } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [finance, setFinance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<DashboardData>("/admin/dashboard"),
      apiFetch<any>("/admin/finance/overview?range=today").catch(() => null),
    ])
      .then(([d, f]) => { setData(d); setFinance(f); })
      .catch((e: any) => push(e?.message || "Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, [push]);

  if (loading) return <div className="p-8 text-sm text-brand-black/75">Loading dashboard...</div>;
  if (!data) return <div className="p-8 text-sm text-brand-black/75">No dashboard data.</div>;

  const s = data.stats;
  const maxRev = Math.max(1, ...data.dailyRevenue.map(d => d.revenuePesewas));

  return (
    <div className="p-6 sm:p-8 space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
        <h1 className="mt-2 font-display text-4xl text-brand-black">Overview</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Orders" value={s.totalOrders} />
        <StatCard label="Today's Orders" value={s.todaysOrders} />
        <StatCard label="Active Orders" value={s.activeOrders} />
        <StatCard label="Completed Orders" value={s.completedOrders} />
        <StatCard label="Cancelled Orders" value={s.cancelledOrders} />
        <StatCard label="Today's Revenue" value={formatGhs(s.todaysRevenuePesewas)} />
        <StatCard label="Pending Payments" value={s.pendingPayments} />
        <StatCard label="Avg Order Value" value={formatGhs(s.averageOrderValuePesewas)} />
      </div>

      {finance?.overview && (
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-brand-black">Financial summary</h2>
              <p className="text-xs text-brand-black/80">Today&apos;s snapshot from real payment and refund records.</p>
            </div>
            <a href="/admin/finance" className="text-sm font-semibold text-accent hover:underline">View full finance dashboard</a>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Today's Refunds" value={formatGhs(finance.overview.refundTotalsPesewas)} />
            <StatCard label="Today's Net Revenue" value={formatGhs(finance.overview.netRevenuePesewas)} />
            <StatCard label="Recorded Discounts" value={formatGhs(finance.overview.discountsGrantedPesewas)} />
          </div>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold text-brand-black">Daily Revenue</h2>
          <div className="mt-4 space-y-3">
            {data.dailyRevenue.length === 0 ? <p className="text-sm text-brand-black/80">No revenue data yet.</p> : data.dailyRevenue.map((d) => (
              <div key={d.date}>
                <div className="flex justify-between text-xs text-brand-black/75 mb-1"><span>{d.date}</span><span>{formatGhs(d.revenuePesewas)}</span></div>
                <div className="h-2 rounded-full bg-black/5"><div className="h-2 rounded-full bg-accent" style={{ width: `${(d.revenuePesewas / maxRev) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold text-brand-black">Order Status Distribution</h2>
          <div className="mt-4 space-y-2">
            {data.statusDistribution.length === 0 ? <p className="text-sm text-brand-black/80">No orders yet.</p> : data.statusDistribution.map((s) => (
              <div key={s.status} className="flex items-center justify-between text-sm border-b border-black/5 py-2">
                <span className="text-brand-black/80">{s.status.replaceAll("_", " ")}</span>
                <span className="font-semibold">{s.count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold text-brand-black">Popular Items</h2>
          <div className="mt-4 space-y-2">
            {data.popularItems.length === 0 ? <p className="text-sm text-brand-black/80">No paid order data yet.</p> : data.popularItems.map((i) => (
              <div key={i.name} className="flex items-center justify-between text-sm border-b border-black/5 py-2">
                <span>{i.name}</span><span className="text-brand-black/75">{i.quantity} sold · {formatGhs(i.revenuePesewas)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold text-brand-black">Recent Orders</h2>
          <div className="mt-4 space-y-2">
            {data.recentOrders.length === 0 ? <p className="text-sm text-brand-black/80">No orders yet.</p> : data.recentOrders.map((o: any) => (
              <div key={o.id} className="flex items-center justify-between text-sm border-b border-black/5 py-2">
                <div><p className="font-medium">{o.reference}</p><p className="text-xs text-brand-black/80">{o.customer?.fullName}</p></div>
                <div className="text-right"><p className="font-medium">{formatGhs(o.totalPesewas)}</p><p className="text-xs text-brand-black/80">{o.orderStatus}</p></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}