"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

const STATUSES = ["","PENDING_ASSIGNMENT","ASSIGNED","ACCEPTED","RIDER_ARRIVED","COLLECTED","OUT_FOR_DELIVERY","DELIVERED","FAILED","CANCELLED"];
const label = (s?: string) => (s||"").replaceAll("_"," ");
const fmt = (v?: string|null) => v ? new Date(v).toLocaleString() : "—";
function Badge({s}:{s:string}){const tone=["DELIVERED"].includes(s)?"bg-green-50 text-green-700":["FAILED","CANCELLED"].includes(s)?"bg-red-50 text-red-700":["PENDING_ASSIGNMENT"].includes(s)?"bg-amber-50 text-amber-700":"bg-blue-50 text-blue-700"; return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${tone}`}>{label(s)}</span>}

export default function AdminDispatchPage() {
  const { push } = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string|null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [riderId, setRiderId] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [assignmentStatus, setAssignmentStatus] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);

  async function load(p=page) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: "20" });
      if (status) qs.set("status", status);
      if (riderId) qs.set("riderId", riderId);
      if (search.trim()) qs.set("search", search.trim());
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      if (assignmentStatus) qs.set("assignmentStatus", assignmentStatus);
      const [d, r] = await Promise.all([
        apiFetch<any>(`/admin/deliveries/dispatch?${qs.toString()}`),
        riders.length ? Promise.resolve({ riders }) : apiFetch<any>("/admin/riders"),
      ]);
      setRows(d.deliveries||[]); setStats(d.stats||null); setTotal(d.total||0); setPage(d.page||p);
      if ((r as any).riders) setRiders((r as any).riders);
    } catch (e:any) { push(e?.message||"Failed to load dispatch board","error"); }
    finally { setLoading(false); }
  }

  async function loadDetail(id: string) {
    try { const d = await apiFetch<any>(`/admin/deliveries/${id}`); setDetail(d.delivery); } catch (e:any) { push(e?.message||"Failed to load delivery","error"); }
  }

  useEffect(()=>{ void load(1); }, [status,riderId,assignmentStatus]); // eslint-disable-line
  useEffect(()=>{ const t=setInterval(()=>{ void load(page); if(selected?.id) void loadDetail(selected.id); }, 20000); return ()=>clearInterval(t); }, [page,status,riderId,assignmentStatus,search,from,to,selected?.id]); // eslint-disable-line

  async function act(key:string, fn:()=>Promise<any>) {
    setBusy(key);
    try { await fn(); push("Updated","success"); await load(page); if (selected?.id) await loadDetail(selected.id); }
    catch(e:any){ push(e?.message||"Action failed","error"); }
    finally { setBusy(null); }
  }

  async function assign(deliveryId:string, riderIdVal:string) {
    if(!riderIdVal) return;
    if(!window.confirm("Assign this rider to the delivery?")) return;
    await act(deliveryId+"assign", ()=>apiFetch(`/admin/deliveries/${deliveryId}/assign`,{method:"POST", body:JSON.stringify({riderId:riderIdVal})}));
  }
  async function intervene(deliveryId:string, action:string) {
    const reason = window.prompt("Reason (required for interventions):") || "";
    if(!reason.trim()) { push("Reason is required","error"); return; }
    const body:any = { action, reason };
    if(action==="reassign") {
      const rid = window.prompt("Enter rider ID to reassign to:") || "";
      if(!rid.trim()) return;
      body.riderId = rid.trim();
    }
    if(!window.confirm(`Confirm ${action} for this delivery?`)) return;
    await act(deliveryId+action, ()=>apiFetch(`/admin/deliveries/${deliveryId}/intervene`,{method:"POST", body:JSON.stringify(body)}));
  }

  const totalPages = Math.max(1, Math.ceil(total/20));
  const availableRiders = riders.filter((r:any)=>r.approvalStatus==="APPROVED" && r.accountStatus==="ACTIVE");

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Dispatch Board</h1>
          <p className="mt-2 text-sm text-brand-black/75">Monitor active deliveries, assign riders, and intervene in dispatch issues.</p>
        </div>
        <div className="flex gap-2"><Button variant="outline" onClick={()=>void load(page)}>Refresh</Button><Button variant="outline" onClick={()=>{setStatus("");setRiderId("");setSearch("");setFrom("");setTo("");setAssignmentStatus("");setTimeout(()=>void load(1),0)}}>Clear</Button></div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[ ["Active deliveries", stats?.activeDeliveries],["Unassigned", stats?.unassignedOrders],["Available riders", stats?.availableRiders],["Busy riders", stats?.busyRiders],["Completed today", stats?.completedToday],["Failed today", stats?.failedToday] ].map(([k,v]:any)=>(
          <div key={k} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">{k}</p><p className="mt-2 font-display text-3xl">{v ?? "—"}</p></div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Order ref, customer phone/name..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm">{STATUSES.map(s=><option key={s} value={s}>{s?label(s):"All statuses"}</option>)}</select>
        <select value={riderId} onChange={e=>setRiderId(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All riders</option>{riders.map((r:any)=><option key={r.id} value={r.id}>{r.user?.fullName||r.id}</option>)}</select>
        <select value={assignmentStatus} onChange={e=>setAssignmentStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All assignment states</option><option value="UNASSIGNED">Unassigned</option><option value="ASSIGNED">Assigned</option></select>
        <input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <input type="date" value={to} onChange={e=>setTo(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <div className="flex gap-2"><Button onClick={()=>void load(1)}>Apply</Button></div>
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : rows.length===0 ? <p className="p-5 text-sm text-brand-black/75">No deliveries found for current filters.</p> : (
          <table className="w-full text-sm min-w-[1150px]">
            <thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Order</th><th className="p-4">Customer / Dropoff</th><th className="p-4">Status</th><th className="p-4">Rider</th><th className="p-4">Updated</th><th className="p-4">Actions</th></tr></thead>
            <tbody>{rows.map((d:any)=>(
              <tr key={d.id} className="border-b border-black/5 align-top hover:bg-black/[0.02]">
                <td className="p-4 cursor-pointer" onClick={()=>{setSelected(d); void loadDetail(d.id);}}><div className="font-medium text-brand-black">{d.orderReference}</div><div className="text-xs text-brand-black/80">{d.order?.orderStatus}</div><div className="text-xs text-brand-black/80">{formatGhs(d.order?.totalPesewas||0)}</div></td>
                <td className="p-4"><div>{d.order?.customer?.fullName||"—"}</div><div className="text-xs text-brand-black/80">{d.order?.customer?.phone||""}</div><div className="text-xs text-brand-black/80 max-w-[260px] mt-1">{d.dropoffLocation?.address || d.order?.delivery?.address || "—"}</div></td>
                <td className="p-4"><Badge s={d.status} />{d.failureReason && <div className="text-xs text-red-600 mt-1">{d.failureReason}</div>}</td>
                <td className="p-4"><div>{d.rider?.fullName || <span className="text-brand-black/75">Unassigned</span>}</div><div className="text-xs text-brand-black/80">{d.rider?.availability||""}</div></td>
                <td className="p-4 text-xs text-brand-black/80">{fmt(d.updatedAt)}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy===d.id+"auto"} onClick={()=>act(d.id+"auto",()=>apiFetch(`/admin/deliveries/${d.id}/auto-assign`,{method:"POST"}))} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5 disabled:opacity-50">Auto-assign</button>
                    <button disabled={busy===d.id+"unassign"} onClick={()=>intervene(d.id,"requeue")} className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/5 disabled:opacity-50">Requeue</button>
                    <select defaultValue="" onChange={e=>{const v=e.target.value; if(v){void assign(d.id,v); e.currentTarget.value="";}}} className="rounded-md border border-black/10 px-2 py-1 text-xs bg-white">
                      <option value="">Assign...</option>
                      {availableRiders.map((r:any)=><option key={r.id} value={r.id}>{r.user?.fullName||r.id} ({r.availability})</option>)}
                    </select>
                    <button onClick={()=>intervene(d.id,"fail")} className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50">Fail</button>
                    <button onClick={()=>intervene(d.id,"cancel")} className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50">Cancel</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm"><Button variant="outline" size="sm" disabled={page<=1} onClick={()=>void load(page-1)}>Prev</Button><span>Page {page} / {totalPages}</span><Button variant="outline" size="sm" disabled={page>=totalPages} onClick={()=>void load(page+1)}>Next</Button></div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30"><div className="h-full w-full max-w-3xl overflow-y-auto bg-[#FBFBFA] border-l border-black/10 shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4"><div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Delivery detail</p><h2 className="font-display text-2xl">{selected.orderReference}</h2></div><button className="rounded-lg border border-black/10 px-3 py-2 text-sm" onClick={()=>{setSelected(null);setDetail(null);}}>Close</button></div>
          {!detail ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : (
            <div className="space-y-5 p-5">
              <section className="rounded-2xl border border-black/10 bg-white p-5 text-sm space-y-2">
                <h3 className="font-semibold text-brand-black">Delivery</h3>
                <div><span className="text-brand-black/80">Status:</span> <Badge s={detail.status} /></div>
                <div><span className="text-brand-black/80">Order:</span> {detail.order?.reference} · {detail.order?.orderStatus}</div>
                <div><span className="text-brand-black/80">Customer:</span> {detail.order?.customer?.fullName} · {detail.order?.customer?.phone}</div>
                <div><span className="text-brand-black/80">Dropoff:</span> {detail.dropoffLocation?.address || detail.order?.delivery?.address || "—"}</div>
                <div><span className="text-brand-black/80">Instructions:</span> {detail.order?.delivery?.instructions || "—"}</div>
                <div><span className="text-brand-black/80">Rider:</span> {detail.rider?.fullName || "Unassigned"} {detail.rider?.phone ? `(${detail.rider.phone})` : ""}</div>
                <div><span className="text-brand-black/80">Failure:</span> {detail.failureReason || detail.cancelledReason || "—"}</div>
              </section>
              <section className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-semibold text-brand-black">Timeline</h3>
                <div className="mt-3 space-y-3">{(detail.statusHistory||[]).length===0 ? <p className="text-sm text-brand-black/75">No events recorded.</p> : detail.statusHistory.map((h:any,i:number)=>(
                  <div key={i} className="flex gap-3 text-sm"><div className="mt-1 h-2.5 w-2.5 rounded-full bg-accent shrink-0" /><div><div className="font-medium">{label(h.status)}</div><div className="text-xs text-brand-black/80">{fmt(h.createdAt)}{h.actorRole?` · ${h.actorRole}`:""}{h.note?` · ${h.note}`:""}</div></div></div>
                ))}</div>
              </section>
              <section className="rounded-2xl border border-black/10 bg-white p-5 text-sm">
                <h3 className="font-semibold text-brand-black">Live location</h3>
                {!detail.riderLocation ? <p className="mt-2 text-brand-black/75">Live tracking unavailable until riders provide location updates.</p> : <div className="mt-2 space-y-1"><div><span className="text-brand-black/80">Lat/Lng:</span> {detail.riderLocation.lat}, {detail.riderLocation.lng}</div><div><span className="text-brand-black/80">Last update:</span> {fmt(detail.riderLocation.updatedAt)}</div></div>}
              </section>
              <section className="rounded-2xl border border-black/10 bg-white p-5 text-sm">
                <h3 className="font-semibold text-brand-black">Proof of delivery</h3>
                {!detail.proof ? <p className="mt-2 text-brand-black/75">No proof recorded.</p> : <div className="mt-2 space-y-1"><div><span className="text-brand-black/80">Type:</span> {detail.proof.type || "—"}</div><div><span className="text-brand-black/80">Value:</span> {detail.proof.value || "—"}</div><div><span className="text-brand-black/80">Note:</span> {detail.proof.note || "—"}</div><div><span className="text-brand-black/80">Confirmed:</span> {fmt(detail.proof.confirmedAt)}</div></div>}
              </section>
              <section className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-semibold text-brand-black">Intervention</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={()=>intervene(detail.id,"requeue")}>Requeue</Button>
                  <Button size="sm" variant="outline" onClick={()=>intervene(detail.id,"fail")}>Mark failed</Button>
                  <Button size="sm" variant="outline" onClick={()=>intervene(detail.id,"cancel")}>Cancel delivery</Button>
                  <Button size="sm" variant="outline" onClick={()=>intervene(detail.id,"reassign")}>Reassign</Button>
                </div>
              </section>
            </div>
          )}
        </div></div>
      )}
    </div>
  );
}
