"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

const NEXT: Record<string, {status:string; label:string}[]> = {
  ACCEPTED: [{status:"RIDER_ARRIVED", label:"Arrived at restaurant"}],
  RIDER_ARRIVED: [{status:"COLLECTED", label:"Order collected"}],
  COLLECTED: [{status:"OUT_FOR_DELIVERY", label:"Start delivery"}],
  OUT_FOR_DELIVERY: [{status:"DELIVERED", label:"Mark delivered"}, {status:"FAILED", label:"Mark failed"}],
};

export default function RiderDeliveriesPage() {
  const { push } = useToast();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try { const d = await apiFetch<{ deliveries: any[] }>("/rider/deliveries"); setDeliveries(d.deliveries); }
    catch (e: any) { push(e?.message || "Failed to load deliveries", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); const id = setInterval(load, 15000); return () => clearInterval(id); }, []);

  async function act(key: string, fn: () => Promise<any>) {
    setBusy(key);
    try { await fn(); push("Updated", "success"); await load(); }
    catch (e: any) { push(e?.message || "Action failed", "error"); }
    finally { setBusy(null); }
  }

  async function sendLocation() {
    if (!navigator.geolocation) return push("Geolocation not supported", "error");
    setBusy("loc");
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        await apiFetch("/rider/location", { method: "POST", body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }) });
        push("Location updated", "success");
      } catch (e: any) { push(e?.message || "Location update failed", "error"); }
      finally { setBusy(null); }
    }, (err) => { setBusy(null); push(err.message || "Location permission denied", "error"); }, { enableHighAccuracy: true, timeout: 10000 });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Deliveries</h1>
        <button onClick={sendLocation} disabled={busy==="loc"} className="rounded-xl border border-black/10 px-3 py-2 text-sm bg-white disabled:opacity-50">{busy==="loc"?"Sending...":"Send location"}</button>
      </div>
      {loading ? <p className="text-sm text-brand-black/60">Loading...</p> : deliveries.length === 0 ? <p className="text-sm text-brand-black/60">No deliveries assigned yet.</p> : deliveries.map(d => {
        const order = d.order;
        const nexts = NEXT[d.status] || [];
        return (
          <div key={d.id} className="rounded-2xl border border-black/10 bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-brand-black/45">{d.orderReference}</p>
                <p className="font-semibold text-lg">{d.status}</p>
                <p className="text-sm text-brand-black/60">{order?.customer?.fullName} · {order?.customer?.phone}</p>
              </div>
              <div className="text-right text-sm font-semibold">{formatGhs(order?.totalPesewas || 0)}</div>
            </div>
            <div className="text-sm text-brand-black/70">
              <p><span className="font-medium">Dropoff:</span> {d.dropoffLocation?.address || order?.delivery?.address || "—"}</p>
              {order?.delivery?.instructions && <p className="mt-1"><span className="font-medium">Instructions:</span> {order.delivery.instructions}</p>}
            </div>
            <div className="text-sm text-brand-black/70">
              <p className="font-medium mb-1">Items</p>
              {(order?.items || []).map((it:any, idx:number) => <div key={idx}>{it.quantity}× {it.name}</div>)}
            </div>
            <div className="flex flex-wrap gap-2">
              {d.status === "ASSIGNED" && <>
                <button disabled={busy===d.id+"a"} onClick={()=>act(d.id+"a", ()=>apiFetch(`/rider/deliveries/${d.id}/accept`,{method:"POST"}))} className="rounded-xl bg-brand-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Accept</button>
                <button disabled={busy===d.id+"r"} onClick={()=>{ const reason = prompt("Reason for rejection (optional)") || ""; act(d.id+"r", ()=>apiFetch(`/rider/deliveries/${d.id}/reject`,{method:"POST", body:JSON.stringify({reason})})); }} className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold disabled:opacity-50">Reject</button>
              </>}
              {nexts.map(n => (
                <button key={n.status} disabled={busy===d.id+n.status} onClick={()=> {
                  if (n.status === "FAILED") {
                    const reason = prompt("Failure reason") || "";
                    if (!reason.trim()) return;
                    return act(d.id+n.status, ()=>apiFetch(`/rider/deliveries/${d.id}/status`,{method:"PATCH", body:JSON.stringify({status:n.status, reason})}));
                  }
                  if (n.status === "DELIVERED") {
                    const recipientName = prompt("Recipient name (optional)") || "";
                    const note = prompt("Delivery note (optional)") || "";
                    return act(d.id+n.status, ()=>apiFetch(`/rider/deliveries/${d.id}/status`,{method:"PATCH", body:JSON.stringify({status:n.status, proof:{recipientName}, note})}));
                  }
                  return act(d.id+n.status, ()=>apiFetch(`/rider/deliveries/${d.id}/status`,{method:"PATCH", body:JSON.stringify({status:n.status})}));
                }} className="rounded-xl bg-brand-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{n.label}</button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}