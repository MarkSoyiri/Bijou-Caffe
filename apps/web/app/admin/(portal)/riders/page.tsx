"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

export default function AdminRidersPage() {
  const { push } = useToast();
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string|null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  async function load() {
    setLoading(true);
    try { const d = await apiFetch<any>("/admin/riders"); setRiders(d.riders || []); }
    catch (e: any) { push(e?.message || "Failed to load riders", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []); // eslint-disable-line

  async function update(id: string, patch: any) {
    setBusy(id);
    try { await apiFetch(`/admin/riders/${id}`, { method: "PATCH", body: JSON.stringify(patch) }); push("Rider updated", "success"); await load(); }
    catch (e: any) { push(e?.message || "Update failed", "error"); }
    finally { setBusy(null); }
  }

  async function openHistory(r: any) {
    setSelected(r);
    try { const d = await apiFetch<any>(`/admin/deliveries/dispatch?riderId=${encodeURIComponent(r.id)}&limit=50`); setHistory(d.deliveries || []); }
    catch { setHistory([]); }
  }

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Riders</h1>
          <p className="mt-2 text-sm text-brand-black/75">Manage rider accounts, availability, assignments, and performance.</p>
        </div>
        <Button variant="outline" onClick={() => void load()}>Refresh</Button>
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : riders.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No riders registered.</p> : (
          <table className="w-full text-sm min-w-[1100px]">
            <thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Rider</th><th className="p-4">Status</th><th className="p-4">Availability</th><th className="p-4">Active</th><th className="p-4">Completed</th><th className="p-4">Failed</th><th className="p-4">Actions</th></tr></thead>
            <tbody>{riders.map(r => (
              <tr key={r.id} className="border-b border-black/5 align-top">
                <td className="p-4"><div className="font-medium text-brand-black">{r.user?.fullName || "—"}</div><div className="text-xs text-brand-black/80">{r.user?.email} · {r.user?.phone}</div><div className="text-xs text-brand-black/80">{r.vehicleType || "—"} {r.vehicleRegistration ? `· ${r.vehicleRegistration}` : ""}</div></td>
                <td className="p-4"><div>{r.approvalStatus}</div><div className="text-xs text-brand-black/80">{r.accountStatus}</div></td>
                <td className="p-4">{r.availability}</td>
                <td className="p-4">{r.activeDeliveries ?? 0}</td>
                <td className="p-4">{r.completedDeliveries ?? 0}</td>
                <td className="p-4">{r.failedDeliveries ?? 0}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy===r.id} onClick={()=>void update(r.id,{approvalStatus:"APPROVED"})} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5">Approve</button>
                    <button disabled={busy===r.id} onClick={()=>void update(r.id,{approvalStatus:"SUSPENDED"})} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5">Suspend</button>
                    <button disabled={busy===r.id} onClick={()=>void update(r.id,{approvalStatus:"REJECTED"})} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5">Reject</button>
                    <button disabled={busy===r.id} onClick={()=>void update(r.id,{availability:r.availability==="AVAILABLE"?"OFFLINE":"AVAILABLE"})} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5">Toggle availability</button>
                    <button onClick={()=>void openHistory(r)} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5">History</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30"><div className="h-full w-full max-w-2xl overflow-y-auto bg-[#FBFBFA] border-l border-black/10 shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4"><div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Rider history</p><h2 className="font-display text-2xl">{selected.user?.fullName}</h2></div><button className="rounded-lg border border-black/10 px-3 py-2 text-sm" onClick={()=>{setSelected(null);setHistory([]);}}>Close</button></div>
          <div className="p-5 space-y-3">
            <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm"><div><span className="text-brand-black/80">Contact:</span> {selected.user?.email} · {selected.user?.phone}</div><div><span className="text-brand-black/80">Status:</span> {selected.approvalStatus} / {selected.accountStatus} / {selected.availability}</div><div><span className="text-brand-black/80">Performance:</span> {selected.completedDeliveries ?? 0} completed, {selected.failedDeliveries ?? 0} failed, {selected.activeDeliveries ?? 0} active</div></div>
            <div className="rounded-2xl border border-black/10 bg-white p-4">
              <h3 className="font-semibold">Recent deliveries</h3>
              <div className="mt-3 space-y-2 text-sm">{history.length===0 ? <p className="text-brand-black/75">No delivery records.</p> : history.map((d:any)=>(<div key={d.id} className="border-b border-black/5 pb-2"><div className="font-medium">{d.orderReference} · {d.status}</div><div className="text-xs text-brand-black/80">{d.order?.customer?.fullName || ""} · {new Date(d.updatedAt).toLocaleString()}</div></div>))}</div>
            </div>
          </div>
        </div></div>
      )}
    </div>
  );
}
