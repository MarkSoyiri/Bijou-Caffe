"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

export default function AdminDeliveriesPage() {
  const { push } = useToast();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [d, r] = await Promise.all([
        apiFetch<{ deliveries: any[] }>("/admin/deliveries"),
        apiFetch<{ riders: any[] }>("/admin/riders"),
      ]);
      setDeliveries(d.deliveries);
      setRiders(r.riders);
    } catch (e: any) {
      push(e?.message || "Failed to load deliveries", "error");
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); const id = setInterval(load, 15000); return () => clearInterval(id); }, []);

  async function act(key: string, fn: () => Promise<any>) {
    setBusy(key);
    try { await fn(); push("Updated", "success"); await load(); }
    catch (e: any) { push(e?.message || "Action failed", "error"); }
    finally { setBusy(null); }
  }

  const stats = useMemo(() => {
    const total = deliveries.length;
    const unassigned = deliveries.filter(d => d.status === "PENDING_ASSIGNMENT").length;
    const active = deliveries.filter(d => ["ASSIGNED","ACCEPTED","RIDER_ARRIVED","COLLECTED","OUT_FOR_DELIVERY"].includes(d.status)).length;
    const completed = deliveries.filter(d => d.status === "DELIVERED").length;
    const failed = deliveries.filter(d => d.status === "FAILED").length;
    const availableRiders = riders.filter(r => r.availability === "AVAILABLE" && r.approvalStatus === "APPROVED").length;
    return { total, unassigned, active, completed, failed, availableRiders };
  }, [deliveries, riders]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Delivery Operations</h1>
          <p className="mt-2 text-sm text-brand-black/75">Monitor dispatch, assign riders, and intervene in delivery issues.</p>
        </div>
        <button onClick={load} className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/5">Refresh</button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[ ["Total", stats.total],["Unassigned", stats.unassigned],["Active", stats.active],["Completed", stats.completed],["Failed", stats.failed],["Available riders", stats.availableRiders] ].map(([l,v]) => (
          <div key={String(l)} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-xs text-brand-black/80">{l}</p><p className="mt-1 font-display text-3xl">{v as any}</p></div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : deliveries.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No delivery records yet. Mark a paid delivery order as ready for pickup to queue dispatch.</p> : (
          <table className="w-full text-sm min-w-[1100px]">
            <thead><tr className="text-left text-brand-black/80 border-b border-black/10">
              <th className="p-4">Order</th><th className="p-4">Customer / Dropoff</th><th className="p-4">Status</th><th className="p-4">Rider</th><th className="p-4">Total</th><th className="p-4">Actions</th>
            </tr></thead>
            <tbody>
              {deliveries.map(d => (
                <tr key={d.id} className="border-b border-black/5 align-top">
                  <td className="p-4"><div className="font-medium">{d.orderReference}</div><div className="text-xs text-brand-black/80">{d.order?.orderStatus}</div></td>
                  <td className="p-4"><div>{d.order?.customer?.fullName || "—"}</div><div className="text-xs text-brand-black/80">{d.order?.customer?.phone}</div><div className="text-xs text-brand-black/80 mt-1 max-w-[260px]">{d.dropoffLocation?.address || d.order?.delivery?.address || "—"}</div></td>
                  <td className="p-4"><span className="rounded-full bg-black/5 px-2 py-1 text-xs">{d.status}</span>{d.failureReason && <div className="text-xs text-red-600 mt-1">{d.failureReason}</div>}</td>
                  <td className="p-4">{d.rider?.fullName || <span className="text-brand-black/75">Unassigned</span>}<div className="text-xs text-brand-black/80">{d.rider?.availability || ""}</div></td>
                  <td className="p-4">{formatGhs(d.order?.totalPesewas || 0)}<div className="text-xs text-brand-black/80">{d.order?.paymentStatus}</div></td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <button disabled={busy===d.id+"auto"} onClick={()=>act(d.id+"auto", ()=>apiFetch(`/admin/deliveries/${d.id}/auto-assign`,{method:"POST"}))} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5 disabled:opacity-50">Auto-assign</button>
                      <button disabled={busy===d.id+"un"} onClick={()=>act(d.id+"un", ()=>apiFetch(`/admin/deliveries/${d.id}/unassign`,{method:"POST", body:JSON.stringify({reason:"Unassigned by admin"})}))} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5 disabled:opacity-50">Unassign</button>
                      <select defaultValue="" onChange={(e)=>{ const riderId=e.target.value; if(!riderId) return; act(d.id+riderId, ()=>apiFetch(`/admin/deliveries/${d.id}/assign`,{method:"POST", body:JSON.stringify({riderId})})); e.currentTarget.value=""; }} className="rounded-md border border-black/10 px-2 py-1 text-xs bg-white">
                        <option value="">Manual assign...</option>
                        {riders.filter(r=>r.approvalStatus==="APPROVED" && r.accountStatus==="ACTIVE").map(r => <option key={r.id} value={r.id}>{r.user?.fullName || r.id} ({r.availability})</option>)}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}