"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";

export default function AdminPaymentsPage() {
  const { push } = useToast();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  async function load() {
    setLoading(true);
    try {
      const q = status ? `?status=${encodeURIComponent(status)}` : "";
      const data = await apiFetch<{ payments: any[] }>(`/admin/payments${q}`);
      setPayments(data.payments);
    } catch (e: any) { push(e?.message || "Failed to load payments", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [status]);

  async function refund(orderReference: string) {
    const reason = prompt("Refund reason (required)");
    if (!reason || !reason.trim()) return;
    if (!confirm(`Initiate refund for ${orderReference}? This calls Paystack refund API.`)) return;
    try {
      await apiFetch(`/admin/payments/${encodeURIComponent(orderReference)}/refund`, { method: "POST", body: JSON.stringify({ reason }) });
      push("Refund initiated/recorded", "success"); await load();
    } catch (e: any) { push(e?.message || "Refund failed", "error"); }
  }

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Payments</h1>
      <div className="mt-6"><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All statuses</option>{["PENDING","SUCCESS","FAILED","ABANDONED"].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : payments.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No payments found.</p> : (
          <table className="w-full text-sm min-w-[1050px]"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Payment Ref</th><th className="p-4">Order</th><th className="p-4">Customer</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Refunds</th><th className="p-4">Action</th></tr></thead>
            <tbody>{payments.map((p, i) => (<tr key={p.reference || i} className="border-b border-black/5"><td className="p-4">{p.reference}</td><td className="p-4">{p.orderReference}</td><td className="p-4">{p.customer?.fullName}</td><td className="p-4 font-medium">{formatGhs(p.amountPesewas || 0)}</td><td className="p-4">{p.status}</td><td className="p-4 text-xs text-brand-black/75">{(p.refunds||[]).length ? (p.refunds||[]).map((r:any)=>`${r.status}:${formatGhs(r.amountPesewas)}`).join(", ") : "—"}</td><td className="p-4">{p.status==="SUCCESS" && !(p.refunds||[]).some((r:any)=>["pending","success","processed"].includes(String(r.status).toLowerCase())) ? <button onClick={()=>refund(p.orderReference)} className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50">Refund</button> : <span className="text-xs text-brand-black/75">—</span>}</td></tr>))}</tbody></table>
        )}
      </div>
    </div>
  );
}