"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

const ORDER_STATUSES = ["PENDING_PAYMENT","AWAITING_CONFIRMATION","CONFIRMED","PREPARING","READY_FOR_COLLECTION","READY_FOR_PICKUP","RIDER_ASSIGNED","RIDER_ACCEPTED","COLLECTED","OUT_FOR_DELIVERY","DELIVERED","CUSTOMER_COLLECTED","COMPLETED","CANCELLED","DELIVERY_FAILED"];
const PAYMENT_STATUSES = ["PENDING","SUCCESS","FAILED","ABANDONED"];
const statusLabel = (s?: string) => (s || "").replaceAll("_", " ");
const money = (v?: number) => formatGhs(Number(v || 0));

function Badge({ children, tone = "neutral" }: { children: any; tone?: "neutral"|"green"|"amber"|"red"|"blue" }) {
  const tones: any = { neutral: "bg-black/5 text-brand-black/80", green: "bg-green-50 text-green-700", amber: "bg-amber-50 text-amber-700", red: "bg-red-50 text-red-700", blue: "bg-blue-50 text-blue-700" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}
function statusTone(s?: string): any {
  if (!s) return "neutral";
  if (["COMPLETED","DELIVERED","CUSTOMER_COLLECTED","SUCCESS"].includes(s)) return "green";
  if (["CANCELLED","DELIVERY_FAILED","FAILED","ABANDONED"].includes(s)) return "red";
  if (["PENDING_PAYMENT","AWAITING_CONFIRMATION","PENDING"].includes(s)) return "amber";
  return "blue";
}
function SummaryCard({ label, value }: { label: string; value: number | string }) {
  return <div className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">{label}</p><p className="mt-2 font-display text-3xl text-brand-black">{value}</p></div>;
}
function fmtDate(v?: string | null) { if (!v) return "—"; const d = new Date(v); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString(); }

function printHtml(title: string, body: string) {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>${title}</title><style>
    body{font-family:Arial,sans-serif;color:#171717;margin:0;padding:24px;font-size:13px}
    h1,h2,h3{margin:0 0 8px} .muted{color:#555} table{width:100%;border-collapse:collapse;margin-top:12px}
    th,td{padding:8px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}
    .row{display:flex;justify-content:space-between;gap:12px} .box{border:1px solid #ddd;border-radius:10px;padding:12px;margin-top:12px}
    .totals td{border:none;padding:4px 0} .totals tr:last-child td{font-weight:700;border-top:1px solid #ddd;padding-top:8px}
    @media print{body{padding:0}}
  </style></head><body>${body}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); }, 250);
}

export default function AdminOrdersPage() {
  const { push } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [fulfilmentType, setFulfilmentType] = useState("");
  const [riderId, setRiderId] = useState("");
  const [sort, setSort] = useState("newest");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [riders, setRiders] = useState<any[]>([]);

  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [allowedTransitions, setAllowedTransitions] = useState<string[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [statusReason, setStatusReason] = useState("");
  const [noteText, setNoteText] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [biz, setBiz] = useState<any>(null);

  async function load(nextPage = page) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (paymentStatus) params.set("paymentStatus", paymentStatus);
      if (fulfilmentType) params.set("fulfilmentType", fulfilmentType);
      if (riderId) params.set("riderId", riderId);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (search.trim()) params.set("search", search.trim());
      if (sort) params.set("sort", sort);
      params.set("page", String(nextPage));
      params.set("limit", "20");
      const data = await apiFetch<any>(`/admin/orders?${params.toString()}`);
      setOrders(data.orders || []);
      setTotal(data.total || 0);
      setPage(data.page || nextPage);
      setSummary(data.summary || null);
    } catch (e: any) { push(e?.message || "Failed to load orders", "error"); }
    finally { setLoading(false); }
  }

  async function loadDetail(reference: string) {
    setDetailLoading(true);
    try {
      const data = await apiFetch<any>(`/admin/orders/${encodeURIComponent(reference)}`);
      setDetail(data.order);
      setAllowedTransitions(data.allowedTransitions || []);
      setNoteText(data.order?.internalNotes || "");
      setStatusReason("");
    } catch (e: any) { push(e?.message || "Failed to load order", "error"); }
    finally { setDetailLoading(false); }
  }

  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get("ref");
      if (ref) setSelectedRef(ref);
    } catch {}
  }, []);

  useEffect(() => { load(1); }, [status, paymentStatus, fulfilmentType, riderId, sort]); // eslint-disable-line
  useEffect(() => { apiFetch<any>("/admin/riders").then(d => setRiders(d.riders || d.data?.riders || [])).catch(() => {}); apiFetch<any>("/admin/settings").then(d=>setBiz(d.settings||d)).catch(()=>{}); }, []);
  useEffect(() => { if (selectedRef) void loadDetail(selectedRef); }, [selectedRef]); // eslint-disable-line
  useEffect(() => {
    const t = setInterval(() => { void load(page); if (selectedRef) void loadDetail(selectedRef); }, 30000);
    return () => clearInterval(t);
  }, [page, selectedRef, status, paymentStatus, fulfilmentType, riderId, sort, from, to, search]); // eslint-disable-line

  const totalPages = Math.max(1, Math.ceil(total / 20));
  const clearFilters = () => { setStatus(""); setPaymentStatus(""); setFulfilmentType(""); setRiderId(""); setSort("newest"); setFrom(""); setTo(""); setSearch(""); setPage(1); setTimeout(() => void load(1), 0); };

  async function doStatusUpdate(nextStatus: string) {
    if (!detail || !nextStatus) return;
    const needsReason = nextStatus === "CANCELLED" || nextStatus === "DELIVERY_FAILED";
    if (needsReason && !statusReason.trim()) { push("A reason is required for this action", "error"); return; }
    const confirmMsg = `Change order ${detail.reference} to ${statusLabel(nextStatus)}?`;
    if (!window.confirm(confirmMsg)) return;
    setBusy("status");
    try {
      await apiFetch(`/admin/orders/${encodeURIComponent(detail.reference)}/status`, { method: "PATCH", body: JSON.stringify({ status: nextStatus, note: statusReason.trim() || undefined }) });
      push("Order status updated", "success");
      await loadDetail(detail.reference);
      await load(page);
    } catch (e: any) { push(e?.message || "Failed to update status", "error"); }
    finally { setBusy(null); }
  }

  async function saveNotes() {
    if (!detail) return;
    setBusy("notes");
    try {
      await apiFetch(`/admin/orders/${encodeURIComponent(detail.reference)}/notes`, { method: "PATCH", body: JSON.stringify({ internalNotes: noteText }) });
      push("Notes saved", "success");
      await loadDetail(detail.reference);
    } catch (e: any) { push(e?.message || "Failed to save notes", "error"); }
    finally { setBusy(null); }
  }

  async function doRefund() {
    if (!detail) return;
    const reason = refundReason.trim();
    if (!reason) { push("Refund reason is required", "error"); return; }
    const amt = refundAmount.trim() ? Number(refundAmount) : undefined;
    if (amt !== undefined && (!Number.isFinite(amt) || amt <= 0)) { push("Invalid refund amount", "error"); return; }
    if (!window.confirm(`Initiate refund for ${detail.reference}? This calls Paystack.`)) return;
    setBusy("refund");
    try {
      await apiFetch(`/admin/payments/${encodeURIComponent(detail.reference)}/refund`, { method: "POST", body: JSON.stringify({ reason, ...(amt ? { amountPesewas: amt } : {}) }) });
      push("Refund initiated", "success");
      setRefundReason(""); setRefundAmount("");
      await loadDetail(detail.reference);
      await load(page);
    } catch (e: any) { push(e?.message || "Refund failed", "error"); }
    finally { setBusy(null); }
  }
  function buildTimeline(o: any) {
    const events: { label: string; at: string; detail?: string }[] = [];
    for (const h of o.statusHistory || []) {
      const labels: any = {
        AWAITING_CONFIRMATION: "Payment received / awaiting confirmation", CONFIRMED: "Order accepted/confirmed", PREPARING: "Preparation started",
        READY_FOR_COLLECTION: "Order ready for collection", READY_FOR_PICKUP: "Order ready for pickup", RIDER_ASSIGNED: "Rider assigned",
        RIDER_ACCEPTED: "Rider accepted", COLLECTED: "Order collected by rider", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivery completed",
        CUSTOMER_COLLECTED: "Customer collected", COMPLETED: "Order completed", CANCELLED: "Order cancelled", DELIVERY_FAILED: "Delivery failed", PENDING_PAYMENT: "Awaiting payment (unpaid)"
      };
      events.push({ label: labels[h.status] || statusLabel(h.status), at: h.createdAt, detail: [h.actorRole, h.note].filter(Boolean).join(" � ") || undefined });
    }
    if (o.payment?.paidAt) { const ch = o.payment.channel || o.payment.method; const detail = ch ? `Paystack · ${String(ch).replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())}` : 'Paystack'; events.push({ label: "Payment confirmed", at: o.payment.paidAt, detail }); }
    for (const r of o.payment?.refunds || []) {
      events.push({ label: `Refund ${String(r.status).toLowerCase()}`, at: r.createdAt, detail: [money(r.amountPesewas), r.reason].filter(Boolean).join(" � ") });
    }
    const seen = new Set<string>();
    return events.filter(e => { const k = `${e.label}|${e.at}|${e.detail||""}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a,b)=> new Date(a.at).getTime()-new Date(b.at).getTime());
  }

  function printReceipt(o: any) {
    const items = (o.items||[]).map((i:any)=>`<tr><td>${i.quantity} x ${i.name}${i.selections?.length?`<div class="muted">${i.selections.map((s:any)=>`${s.groupName}: ${s.optionLabel}`).join(", ")}</div>`:""}${i.specialInstructions?`<div class="muted">Note: ${i.specialInstructions}</div>`:""}</td><td style="text-align:right">${money(i.finalLineTotalPesewas)}</td></tr>`).join("");
    const contact = [biz?.contact?.phone, biz?.contact?.email, biz?.contact?.address].filter(Boolean).join(" · ");
    const body = `<div class="row"><div><h1>${biz?.cafeInfo?.name || "BIJOU CAFFE"}</h1><div class="muted">Customer Receipt</div>${contact?`<div class="muted">${contact}</div>`:""}</div><div style="text-align:right"><div><strong>${o.reference}</strong></div><div class="muted">${fmtDate(o.createdAt)}</div></div></div>
      <div class="box"><strong>Customer</strong><div>${o.customer?.fullName||""}</div><div class="muted">${o.customer?.phone||""} ${o.customer?.email||""}</div></div>
      <div class="box"><strong>${o.fulfilmentType==="DELIVERY"?"Delivery":"Pickup"}</strong><div>${o.fulfilmentType==="DELIVERY"?[o.delivery?.address,o.delivery?.area,o.delivery?.city].filter(Boolean).join(", "):(o.pickup?.location||"Pickup")}</div></div>
      <table><thead><tr><th>Item</th><th style="text-align:right">Total</th></tr></thead><tbody>${items}</tbody></table>
      <div class="box"><table class="totals"><tr><td>Subtotal</td><td style="text-align:right">${money(o.subtotalPesewas)}</td></tr><tr><td>Discount</td><td style="text-align:right">-${money(o.discountTotalPesewas)}</td></tr><tr><td>Delivery fee</td><td style="text-align:right">${money(o.deliveryFeePesewas)}</td></tr><tr><td>Total</td><td style="text-align:right">${money(o.totalPesewas)}</td></tr></table>
      <div class="muted" style="margin-top:8px">Payment: ${o.payment?.status||""} · ${o.payment?.method||o.payment?.channel||""} · ${o.payment?.reference||""}</div></div>`;
    printHtml(`Receipt ${o.reference}`, body);
  }

  function printKitchenTicket(o: any) {
    const items = (o.items||[]).map((i:any)=>`<tr><td style="font-size:16px;font-weight:700">${i.quantity} x</td><td><div style="font-size:15px;font-weight:700">${i.name}</div>${i.selections?.length?`<div>${i.selections.map((s:any)=>`${s.groupName}: ${s.optionLabel}`).join(", ")}</div>`:""}${i.specialInstructions?`<div><strong>Note:</strong> ${i.specialInstructions}</div>`:""}</td></tr>`).join("");
    const body = `<h1>KITCHEN TICKET</h1><h2>${o.reference}</h2><div class="muted">${fmtDate(o.createdAt)} � ${statusLabel(o.orderStatus)} � ${o.fulfilmentType}</div>
      <div class="box"><strong>Fulfilment</strong><div>${o.fulfilmentType==="DELIVERY"?[o.delivery?.address,o.delivery?.area].filter(Boolean).join(", "):(o.pickup?.location||"Pickup")}</div>${o.delivery?.instructions?`<div><strong>Instructions:</strong> ${o.delivery.instructions}</div>`:""}</div>
      <table><thead><tr><th>Qty</th><th>Item</th></tr></thead><tbody>${items}</tbody></table>`;
    printHtml(`Kitchen Ticket ${o.reference}`, body);
  }

  const timeline = useMemo(() => detail ? buildTimeline(detail) : [], [detail]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Orders</h1>
          <p className="mt-2 text-sm text-brand-black/75">Operational workspace for order management, fulfilment, notes, receipts, and refunds.</p>
        </div>
        <div className="flex gap-2"><Button variant="outline" onClick={() => void load(page)}>Refresh</Button><Button variant="outline" onClick={clearFilters}>Clear filters</Button></div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Orders" value={summary?.totalOrders ?? "�"} />
        <SummaryCard label="Awaiting Confirmation" value={summary?.awaitingConfirmation ?? "�"} />
        <SummaryCard label="Being Prepared" value={summary?.beingPrepared ?? "�"} />
        <SummaryCard label="Ready for Collection/Pickup" value={summary?.readyForCollection ?? "�"} />
        <SummaryCard label="Out for Delivery" value={summary?.outForDelivery ?? "�"} />
        <SummaryCard label="Completed" value={summary?.completed ?? "�"} />
        <SummaryCard label="Cancelled / Failed" value={summary?.cancelledOrFailed ?? "�"} />
        <SummaryCard label="Results (filtered)" value={total} />
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference, customer, phone..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={status} onChange={(e)=>setStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All order statuses</option>{ORDER_STATUSES.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        <select value={paymentStatus} onChange={(e)=>setPaymentStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All payment statuses</option>{PAYMENT_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
        <select value={fulfilmentType} onChange={(e)=>setFulfilmentType(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All fulfilment types</option><option value="DELIVERY">Delivery</option><option value="PICKUP">Pickup</option></select>
        <select value={riderId} onChange={(e)=>setRiderId(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All riders</option>{riders.map((r:any)=><option key={r.id} value={r.id}>{r.user?.fullName || r.fullName || r.id}</option>)}</select>
        <select value={sort} onChange={(e)=>setSort(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="value_desc">Order value: high to low</option><option value="value_asc">Order value: low to high</option></select>
        <input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <input type="date" value={to} onChange={(e)=>setTo(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
      </div>
      <div className="mt-3 flex gap-2"><Button onClick={() => void load(1)}>Apply</Button></div>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading orders...</p> : orders.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No orders found.</p> : (
          <table className="w-full text-sm min-w-[1180px]">
            <thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Reference</th><th className="p-4">Customer</th><th className="p-4">Fulfilment</th><th className="p-4">Total</th><th className="p-4">Payment</th><th className="p-4">Status</th><th className="p-4">Est. time</th><th className="p-4">Rider</th></tr></thead>
            <tbody>{orders.map((o:any) => (
              <tr key={o.id} className="border-b border-black/5 cursor-pointer hover:bg-black/[0.02]" onClick={() => setSelectedRef(o.reference)}>
                <td className="p-4"><div className="font-medium text-brand-black">{o.reference}</div><div className="text-xs text-brand-black/80">{fmtDate(o.createdAt)}</div></td>
                <td className="p-4"><div>{o.customer?.fullName}</div><div className="text-xs text-brand-black/80">{o.customer?.phone}</div></td>
                <td className="p-4">{o.fulfilmentType}</td>
                <td className="p-4 font-medium">{money(o.totalPesewas)}</td>
                <td className="p-4"><Badge tone={statusTone(o.payment?.status)}>{o.payment?.status}</Badge></td>
                <td className="p-4"><Badge tone={statusTone(o.orderStatus)}>{statusLabel(o.orderStatus)}</Badge></td>
                <td className="p-4 text-xs text-brand-black/80">
                  {o.estimate ? (o.fulfilmentType === "DELIVERY" ? o.estimate.label : o.estimate.prepLabel) : "-"}
                </td>
                <td className="p-4 text-xs text-brand-black/80">{o.deliveryInfo?.riderName || "�"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm"><Button variant="outline" size="sm" disabled={page<=1} onClick={()=>void load(page-1)}>Prev</Button><span>Page {page} / {totalPages}</span><Button variant="outline" size="sm" disabled={page>=totalPages} onClick={()=>void load(page+1)}>Next</Button></div>
      {selectedRef && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="h-full w-full max-w-3xl overflow-y-auto bg-[#FBFBFA] shadow-2xl border-l border-black/10">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4">
              <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Order detail</p><h2 className="font-display text-2xl text-brand-black">{selectedRef}</h2></div>
              <button onClick={() => { setSelectedRef(null); setDetail(null); }} className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/5">Close</button>
            </div>

            {detailLoading || !detail ? <p className="p-5 text-sm text-brand-black/75">Loading order...</p> : (
              <div className="space-y-5 p-5">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => printReceipt(detail)}>Print receipt</Button>
                  <Button variant="outline" size="sm" onClick={() => printKitchenTicket(detail)}>Print kitchen ticket</Button>
                </div>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Order information</h3>
                  <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div><span className="text-brand-black/80">Reference</span><div className="font-medium">{detail.reference}</div></div>
                    <div><span className="text-brand-black/80">Created</span><div>{fmtDate(detail.createdAt)}</div></div>
                    <div><span className="text-brand-black/80">Order status</span><div><Badge tone={statusTone(detail.orderStatus)}>{statusLabel(detail.orderStatus)}</Badge></div></div>
                    <div><span className="text-brand-black/80">Payment status</span><div><Badge tone={statusTone(detail.payment?.status)}>{detail.payment?.status}</Badge></div></div>
                    <div><span className="text-brand-black/80">Fulfilment</span><div>{detail.fulfilmentType}</div></div>
                  </div>
                  {detail.estimate && (
                    <div className="mt-4 rounded-xl border border-black/10 bg-[#FAFAF8] px-4 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-black/45">Estimated time</p>
                      <p className="mt-1 text-sm font-semibold text-brand-black">
                        {detail.fulfilmentType === "DELIVERY" ? `Estimated delivery: ${detail.estimate.label}` : `Estimated ready: ${detail.estimate.prepLabel}`}
                      </p>
                      <p className="mt-1 text-[11px] text-brand-black/55">
                        Prep {detail.estimate.prepLabel}
                        {detail.fulfilmentType === "DELIVERY" && detail.estimate.deliveryMinutesMin != null
                          ? ` · Delivery ${detail.estimate.deliveryMinutesMin}–${detail.estimate.deliveryMinutesMax} min`
                          : ""}
                        {detail.estimate.calculatedAt ? ` · Updated ${fmtDate(detail.estimate.calculatedAt)}` : ""}
                      </p>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Customer</h3>
                  <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div><span className="text-brand-black/80">Name</span><div className="font-medium">{detail.customer?.fullName}</div></div>
                    <div><span className="text-brand-black/80">Phone</span><div>{detail.customer?.phone || "�"}</div></div>
                    <div><span className="text-brand-black/80">Email</span><div>{detail.customer?.email || "�"}</div></div>
                    <div><span className="text-brand-black/80">Account</span><div>{detail.userId ? <span className="text-accent font-medium">Linked account ({detail.userId})</span> : "Guest"}</div></div>
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Items</h3>
                  <div className="mt-3 space-y-3">
                    {(detail.items||[]).map((i:any, idx:number)=>(
                      <div key={idx} className="flex gap-3 border-b border-black/5 pb-3 last:border-0 last:pb-0">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-black/5">{i.image ? <img src={i.image} alt="" className="h-full w-full object-cover" /> : null}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-3"><div className="font-medium text-brand-black">{i.quantity} x {i.name}</div><div className="font-medium">{money(i.finalLineTotalPesewas)}</div></div>
                          <div className="text-xs text-brand-black/80">Unit {money(i.unitPricePesewas)} � Base {money(i.basePricePesewas)} � Customizations {money(i.customizationTotalPesewas)}</div>
                          {i.selections?.length>0 && <div className="mt-1 text-xs text-brand-black/80">{i.selections.map((s:any)=>`${s.groupName}: ${s.optionLabel}${s.priceDeltaPesewas?` (+${money(s.priceDeltaPesewas)})`:""}`).join(" � ")}</div>}
                          {i.specialInstructions && <div className="mt-1 text-xs text-brand-black/80">Instruction: {i.specialInstructions}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Financial summary</h3>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-brand-black/80">Subtotal</span><span>{money(detail.subtotalPesewas)}</span></div>
                    <div className="flex justify-between"><span className="text-brand-black/80">Discount / promotion</span><span>-{money(detail.discountTotalPesewas)}</span></div>
                    {detail.promotion && <div className="text-xs text-brand-black/80">Promotion: {detail.promotion.name}{detail.promotion.code ? ` (${detail.promotion.code})` : ""}</div>}
                    <div className="flex justify-between"><span className="text-brand-black/80">Delivery fee</span><span>{money(detail.deliveryFeePesewas)}</span></div>
                    <div className="flex justify-between border-t border-black/10 pt-2 font-semibold"><span>Total</span><span>{money(detail.totalPesewas)}</span></div>
                    <div className="flex justify-between"><span className="text-brand-black/80">Payment method</span><span>{(() => { const ch = detail.payment?.channel || detail.payment?.method; const channelLabel = ch ? String(ch).replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()) : null; const provider = detail.payment?.provider || (ch ? "Paystack" : null); return [provider, channelLabel].filter(Boolean).join(" · ") || "—"; })()}</span></div>
                    <div className="flex justify-between"><span className="text-brand-black/80">Payment reference</span><span className="font-mono text-xs">{detail.payment?.reference || "�"}</span></div>
                    <div className="flex justify-between"><span className="text-brand-black/80">Paid at</span><span>{fmtDate(detail.payment?.paidAt)}</span></div>
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Fulfilment</h3>
                  <div className="mt-3 text-sm space-y-2">
                    {detail.fulfilmentType === "DELIVERY" ? (
                      <>
                        <div><span className="text-brand-black/80">Address: </span>{[detail.delivery?.address, detail.delivery?.area, detail.delivery?.city, detail.delivery?.region].filter(Boolean).join(", ") || "?"}</div>
                        <div><span className="text-brand-black/80">Landmark: </span>{detail.delivery?.landmark || "?"}</div>
                        <div><span className="text-brand-black/80">Instructions: </span>{detail.delivery?.instructions || "?"}</div>
                        {(() => {
                          const loc = detail.delivery?.mapLocation;
                          const hasCoords = !!loc && typeof loc.lat === "number" && typeof loc.lng === "number";
                          const addr = [detail.delivery?.address, detail.delivery?.area, detail.delivery?.city, detail.delivery?.region].filter(Boolean).join(", ");
                          const mapsUrl = hasCoords
                            ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(loc.lat)},${encodeURIComponent(loc.lng)}&travelmode=driving`
                            : (addr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}` : null);
                          return (
                            <div className="mt-3 rounded-xl border border-black/10 bg-[#FAFAF8] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-black/45">Delivery location</p>
                                  <p className="mt-1 text-xs text-brand-black/70">
                                    {hasCoords ? ((loc as any).label || `GPS pin shared (${loc.source === "MAP" ? "map pin" : "device GPS"})`) : "No GPS pin shared for this order."}
                                  </p>
                                </div>
                                {mapsUrl && (
                                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-brand-black hover:bg-black/[0.02]">
                                    Open in Google Maps
                                  </a>
                                )}
                              </div>
                              {hasCoords && (
                                <div className="mt-2 space-y-1 text-xs text-brand-black/75">
                                  <div><span className="text-brand-black/55">Coordinates: </span>{loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}</div>
                                  {typeof loc.accuracy === "number" && <div><span className="text-brand-black/55">Accuracy: </span>~{Math.round(loc.accuracy)}m</div>}
                                  {loc.capturedAt && <div><span className="text-brand-black/55">Captured: </span>{fmtDate(loc.capturedAt)}</div>}
                                  <div className="mt-2 overflow-hidden rounded-lg border border-black/10 bg-white">
                                    <iframe
                                      title="Delivery location map"
                                      className="h-44 w-full"
                                      loading="lazy"
                                      referrerPolicy="no-referrer-when-downgrade"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng-0.01}%2C${loc.lat-0.01}%2C${loc.lng+0.01}%2C${loc.lat+0.01}&layer=mapnik&marker=${loc.lat}%2C${loc.lng}`}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    ) : (
                      <>
                        <div><span className="text-brand-black/80">Pickup location: </span>{detail.pickup?.location || "?"}</div>
                        <div><span className="text-brand-black/80">Pickup time: </span>{detail.pickup?.pickupTime || "?"}</div>
                      </>
                    )}
                    <div><span className="text-brand-black/80">Assigned rider: </span>{detail.deliveryInfo?.riderName || "Unassigned"} {detail.deliveryInfo?.riderPhone ? `(${detail.deliveryInfo.riderPhone})` : ""}</div>
                    <div><span className="text-brand-black/80">Delivery status: </span>{detail.deliveryInfo?.status || "?"}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Order timeline</h3>
                  <div className="mt-3 space-y-3">
                    {timeline.length === 0 ? <p className="text-sm text-brand-black/75">No timeline events recorded.</p> : timeline.map((e:any, idx:number)=>(
                      <div key={idx} className="flex gap-3 text-sm">
                        <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
                        <div><div className="font-medium text-brand-black">{e.label}</div><div className="text-xs text-brand-black/80">{fmtDate(e.at)}{e.detail ? ` � ${e.detail}` : ""}</div></div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Internal notes</h3>
                  <p className="mt-1 text-xs text-brand-black/80">Internal only. Never shown on storefront or tracking page.</p>
                  <textarea value={noteText} onChange={(e)=>setNoteText(e.target.value)} rows={4} className="mt-3 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" placeholder="Add internal notes for staff..." />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-brand-black/80">{detail.internalNotesUpdatedAt ? `Last updated ${fmtDate(detail.internalNotesUpdatedAt)}${detail.internalNotesUpdatedByName ? ` by ${detail.internalNotesUpdatedByName}` : ""}` : "No internal notes yet."}</div>
                    <Button size="sm" onClick={() => void saveNotes()} disabled={busy==="notes"}>{busy==="notes"?"Saving...":"Save notes"}</Button>
                  </div>
                </section>

                {detail.orderStatus === "AWAITING_CONFIRMATION" && detail.payment?.status === "SUCCESS" && (
                  <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-900">Paid — awaiting admin confirmation</p>
                    <p className="mt-1 text-xs text-amber-800">Payment was verified successfully. Confirm this order to dispatch it to Kitchen. Kitchen will not see it until it is confirmed.</p>
                  </section>
                )}
                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Status management</h3>
                  <p className="mt-1 text-xs text-brand-black/80">Only valid next actions are shown. Cancellation and delivery failure require a reason.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {allowedTransitions.length === 0 ? <span className="text-sm text-brand-black/75">No further transitions available.</span> : allowedTransitions.map((s:string)=>{
                      const label = s === "CONFIRMED" ? "Confirm order" : s === "CANCELLED" ? "Reject / Cancel order" : statusLabel(s);
                      return <Button key={s} variant={s==="CANCELLED"||s==="DELIVERY_FAILED"?"outline":"secondary"} size="sm" disabled={busy==="status"} onClick={()=>void doStatusUpdate(s)}>{label}</Button>;
                    })}
                  </div>
                  <label className="mt-3 block text-sm text-brand-black/80">Reason / note (required for cancel or delivery failed)
                    <textarea value={statusReason} onChange={(e)=>setStatusReason(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" placeholder="Reason for status change..." />
                  </label>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Payment attempts</h3>
                  <p className="mt-1 text-xs text-brand-black/80">Paystack verification is server-side. The latest attempt reflects the current payment reference.</p>
                  <div className="mt-3 space-y-2 text-sm">
                    {(() => {
                      const attempts = Array.isArray(detail.payment?.attempts) && detail.payment.attempts.length > 0
                        ? detail.payment.attempts
                        : (detail.payment?.reference ? [{ reference: detail.payment.reference, status: detail.payment.status, amountPesewas: detail.payment.amountPesewas, channel: detail.payment.channel, method: detail.payment.method, paystackTransactionId: detail.payment.paystackTransactionId, paidAt: detail.payment.paidAt, createdAt: detail.createdAt, failureReason: null }] : []);
                      return attempts.length === 0 ? <p className="text-brand-black/75">No payment attempts recorded.</p> : attempts.slice().reverse().map((a:any, idx:number) => (
                        <div key={`${a.reference}-${idx}`} className="rounded-xl border border-black/10 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium">{a.reference}</span>
                            <Badge tone={statusTone(String(a.status).toUpperCase())}>{String(a.status).toUpperCase()}</Badge>
                          </div>
                          <div className="mt-1 text-xs text-brand-black/80">
                            {money(a.amountPesewas)}{a.channel || a.method ? ` · ${a.channel || a.method}` : ""}{a.paystackTransactionId ? ` · Tx ${a.paystackTransactionId}` : ""}
                          </div>
                          <div className="mt-1 text-xs text-brand-black/80">
                            {a.paidAt ? `Paid ${fmtDate(a.paidAt)}` : a.verifiedAt ? `Verified ${fmtDate(a.verifiedAt)}` : a.initializedAt ? `Initialized ${fmtDate(a.initializedAt)}` : a.createdAt ? `Created ${fmtDate(a.createdAt)}` : ""}
                            {a.failureReason ? ` · ${a.failureReason}` : ""}
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </section>

                <section className="rounded-2xl border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-brand-black">Refunds</h3>
                  <p className="mt-1 text-xs text-brand-black/80">Financial action. Backend enforces `ADMIN_FINANCIAL_MANAGE`. Refunds are processed through Paystack and recorded only on verified backend confirmation.</p>
                  <div className="mt-3 space-y-2 text-sm">
                    {(detail.payment?.refunds||[]).length === 0 ? <p className="text-brand-black/75">No refunds recorded.</p> : (detail.payment.refunds.map((r:any, idx:number)=>(
                      <div key={idx} className="rounded-xl border border-black/10 p-3"><div className="flex justify-between gap-3"><span className="font-medium">{money(r.amountPesewas)}</span><Badge tone={statusTone(String(r.status).toUpperCase())}>{String(r.status).toUpperCase()}</Badge></div><div className="text-xs text-brand-black/80 mt-1">{fmtDate(r.createdAt)}{r.reason ? ` � ${r.reason}` : ""}{r.refundId ? ` � Ref ${r.refundId}` : ""}</div></div>
                    )))}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm text-brand-black/80">Amount (pesewas, optional for full refund)<input value={refundAmount} onChange={(e)=>setRefundAmount(e.target.value)} type="number" min="1" className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" /></label>
                    <label className="text-sm text-brand-black/80">Reason<input value={refundReason} onChange={(e)=>setRefundReason(e.target.value)} className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" placeholder="Refund reason" /></label>
                  </div>
                  <div className="mt-3"><Button variant="outline" size="sm" disabled={busy==="refund"} onClick={()=>void doRefund()}>{busy==="refund"?"Processing...":"Initiate refund"}</Button></div>
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
