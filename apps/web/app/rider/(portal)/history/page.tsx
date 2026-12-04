"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";

export default function RiderHistoryPage() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch<{deliveries:any[]}>("/rider/deliveries").then(d=>setDeliveries(d.deliveries.filter((x:any)=>["DELIVERED","FAILED","CANCELLED"].includes(x.status)))).finally(()=>setLoading(false)); }, []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">History</h1>
      {loading ? <p className="text-sm text-brand-black/60">Loading...</p> : deliveries.length === 0 ? <p className="text-sm text-brand-black/60">No completed deliveries yet.</p> : deliveries.map(d => (
        <div key={d.id} className="rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex justify-between gap-3"><div><p className="font-semibold">{d.orderReference}</p><p className="text-sm text-brand-black/60">{d.status}</p></div><div className="text-sm font-semibold">{formatGhs(d.order?.totalPesewas || 0)}</div></div>
          <p className="text-sm text-brand-black/60 mt-1">{d.dropoffLocation?.address || "—"}</p>
        </div>
      ))}
    </div>
  );
}