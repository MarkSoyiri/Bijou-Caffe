"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type RangeKey = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "lastMonth" | "custom";
const ranges: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" }, { key: "yesterday", label: "Yesterday" }, { key: "last7", label: "Last 7 days" },
  { key: "last30", label: "Last 30 days" }, { key: "thisMonth", label: "This month" }, { key: "lastMonth", label: "Last month" }, { key: "custom", label: "Custom" },
];

function Stat({ label, value, change }: { label: string; value: string; change?: number }) {
  const up = (change ?? 0) >= 0;
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">{label}</p>
      <p className="mt-3 font-display text-3xl text-brand-black">{value}</p>
      {change !== undefined && <p className={`mt-2 text-xs font-medium ${up ? "text-accent" : "text-red-600"}`}>{up ? "▲" : "▼"} {Math.abs(change)}% vs previous period</p>}
    </div>
  );
}

function Bars({ rows, valueKey, labelKey, money }: { rows: any[]; valueKey: string; labelKey: string; money?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey] || 0)));
  if (!rows.length) return <p className="text-sm text-brand-black/80">No data for this period.</p>;
  return <div className="space-y-3">{rows.map((r, i) => (
    <div key={i}>
      <div className="mb-1 flex justify-between text-xs text-brand-black/75"><span className="truncate pr-3">{String(r[labelKey])}</span><span>{money ? formatGhs(Number(r[valueKey]||0)) : Number(r[valueKey]||0)}</span></div>
      <div className="h-2 rounded-full bg-black/5"><div className="h-2 rounded-full bg-accent" style={{ width: `${(Number(r[valueKey]||0)/max)*100}%` }} /></div>
    </div>
  ))}</div>;
}

export default function AdminFinancePage() {
  const { push } = useToast();
  const [tab, setTab] = useState<"overview"|"transactions"|"expenses"|"reports">("overview");
  const [range, setRange] = useState<RangeKey>("last30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [granularity, setGranularity] = useState<"day"|"week"|"month">("day");
  const [overview, setOverview] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // transactions
  const [txs, setTxs] = useState<any[]>([]);
  const [txTotal, setTxTotal] = useState(0);
  const [txPage, setTxPage] = useState(1);
  const [txStatus, setTxStatus] = useState("");
  const [txMethod, setTxMethod] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [txLoading, setTxLoading] = useState(false);
  const [txDetail, setTxDetail] = useState<any>(null);

  // expenses
  const [expenses, setExpenses] = useState<any[]>([]);
  const [expLoading, setExpLoading] = useState(false);
  const [expForm, setExpForm] = useState({ category: "INGREDIENTS_FOOD_SUPPLIES", description: "", amountPesewas: "", expenseDate: new Date().toISOString().slice(0,10), receiptUrl: "", paymentStatus: "UNPAID", vendor: "", notes: "" });
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  function qs(extra: Record<string,string> = {}) {
    const p = new URLSearchParams({ range, granularity, ...extra });
    if (range === "custom") { if (from) p.set("from", from); if (to) p.set("to", to); }
    return p.toString();
  }

  async function loadFinance() {
    setLoading(true);
    try {
      const [o, a] = await Promise.all([
        apiFetch<any>(`/admin/finance/overview?${qs()}`),
        apiFetch<any>(`/admin/finance/analytics?${qs()}`),
      ]);
      setOverview(o); setAnalytics(a);
    } catch (e: any) { push(e?.message || "Failed to load finance data", "error"); }
    finally { setLoading(false); }
  }

  async function loadTxs(page = txPage) {
    setTxLoading(true);
    try {
      const p = new URLSearchParams({ page: String(page), limit: "20" });
      if (txStatus) p.set("status", txStatus);
      if (txMethod) p.set("paymentMethod", txMethod);
      if (txSearch) p.set("search", txSearch);
      if (range === "custom") { if (from) p.set("from", from); if (to) p.set("to", to); }
      else { p.set("from", ""); } // keep simple; server handles
      const data = await apiFetch<any>(`/admin/finance/transactions?${p.toString()}`);
      setTxs(data.transactions || []); setTxTotal(data.total || 0); setTxPage(data.page || 1);
    } catch (e: any) { push(e?.message || "Failed to load transactions", "error"); }
    finally { setTxLoading(false); }
  }

  async function loadExpenses() {
    setExpLoading(true);
    try {
      const data = await apiFetch<any>("/admin/expenses?limit=50");
      setExpenses(data.expenses || []);
    } catch (e: any) { push(e?.message || "Failed to load expenses", "error"); }
    finally { setExpLoading(false); }
  }

  useEffect(() => { void loadFinance(); }, [range, granularity]); // eslint-disable-line
  useEffect(() => { if (tab === "transactions") void loadTxs(1); }, [tab, txStatus, txMethod]); // eslint-disable-line
  useEffect(() => { if (tab === "expenses") void loadExpenses(); }, [tab]);

  const ov = overview?.overview;
  const cmp = new Map<string, number>((overview?.comparison || []).map((c: any) => [c.key, c.changePercent]));

  async function openTx(ref: string) {
    try { const d = await apiFetch<any>(`/admin/finance/transactions/${encodeURIComponent(ref)}`); setTxDetail(d.transaction); } catch (e: any) { push(e?.message || "Failed to load transaction", "error"); }
  }

  async function saveExpense() {
    try {
      const payload = { ...expForm, amountPesewas: Number(expForm.amountPesewas), expenseDate: new Date(expForm.expenseDate).toISOString(), receiptUrl: expForm.receiptUrl || null, vendor: expForm.vendor || null, notes: expForm.notes || null };
      if (editingExpenseId) {
        await apiFetch(`/admin/expenses/${editingExpenseId}`, { method: "PATCH", body: JSON.stringify(payload) });
        push("Expense updated", "success");
      } else {
        await apiFetch("/admin/expenses", { method: "POST", body: JSON.stringify(payload) });
        push("Expense recorded", "success");
      }
      setEditingExpenseId(null);
      setExpForm({ category: "INGREDIENTS_FOOD_SUPPLIES", description: "", amountPesewas: "", expenseDate: new Date().toISOString().slice(0,10), receiptUrl: "", paymentStatus: "UNPAID", vendor: "", notes: "" });
      await loadExpenses(); await loadFinance();
    } catch (e: any) { push(e?.message || "Failed to save expense", "error"); }
  }

  async function archiveExpense(id: string) {
    if (!confirm("Archive this expense?")) return;
    try { await apiFetch(`/admin/expenses/${id}/archive`, { method: "POST" }); push("Expense archived", "success"); await loadExpenses(); await loadFinance(); } catch (e: any) { push(e?.message || "Failed to archive expense", "error"); }
  }

  async function exportReport(type: string, format: "csv" | "xlsx") {
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
    const p = new URLSearchParams({ range, type, format });
    if (range === "custom") { if (from) p.set("from", from); if (to) p.set("to", to); }
    try {
      const res = await fetch(`${base}/admin/finance/export?${p.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-report.${format}`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) { push(e?.message || "Export failed", "error"); }
  }

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Finance & Analytics</h1>
          <p className="mt-2 text-sm text-brand-black/75">Real financial data from orders, payments, refunds, and recorded expenses.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {ranges.map((r) => <button key={r.key} onClick={() => setRange(r.key)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${range===r.key?"bg-brand-black text-white":"bg-white border border-black/10 text-brand-black/80"}`}>{r.label}</button>)}
        {range === "custom" && <><input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="rounded-xl border border-black/10 px-3 py-1.5 text-xs" /><input type="date" value={to} onChange={e=>setTo(e.target.value)} className="rounded-xl border border-black/10 px-3 py-1.5 text-xs" /><Button size="sm" variant="outline" onClick={() => void loadFinance()}>Apply</Button></>}
        <select value={granularity} onChange={e=>setGranularity(e.target.value as any)} className="rounded-xl border border-black/10 px-3 py-1.5 text-xs"><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></select>
      </div>

      <div className="flex gap-2 border-b border-black/10 pb-2">{(["overview","transactions","expenses","reports"] as const).map(t => <button key={t} onClick={()=>setTab(t)} className={`px-3 py-2 text-sm font-semibold capitalize ${tab===t?"text-brand-black border-b-2 border-accent":"text-brand-black/80"}`}>{t}</button>)}</div>

      {tab === "overview" && <>
        {loading ? <p className="text-sm text-brand-black/75">Loading finance...</p> : !ov ? <p className="text-sm text-brand-black/75">No data.</p> : <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Total Revenue" value={formatGhs(ov.totalRevenuePesewas)} change={cmp.get("totalRevenuePesewas")} />
            <Stat label="Gross Sales" value={formatGhs(ov.grossSalesPesewas)} change={cmp.get("grossSalesPesewas")} />
            <Stat label="Net Revenue" value={formatGhs(ov.netRevenuePesewas)} change={cmp.get("netRevenuePesewas")} />
            <Stat label="Total Orders" value={String(ov.totalOrders)} change={cmp.get("totalOrders")} />
            <Stat label="Avg Order Value" value={formatGhs(ov.averageOrderValuePesewas)} change={cmp.get("averageOrderValuePesewas")} />
            <Stat label="Successful Payments" value={String(ov.successfulPayments)} />
            <Stat label="Pending Payments" value={String(ov.pendingPayments)} />
            <Stat label="Failed Payments" value={String(ov.failedPayments)} />
            <Stat label="Refund Totals" value={formatGhs(ov.refundTotalsPesewas)} change={cmp.get("refundTotalsPesewas")} />
            <Stat label="Discounts Granted" value={formatGhs(ov.discountsGrantedPesewas)} change={cmp.get("discountsGrantedPesewas")} />
            <Stat label="Delivery Fees Collected" value={formatGhs(ov.deliveryFeesCollectedPesewas)} change={cmp.get("deliveryFeesCollectedPesewas")} />
            <Stat label="Recorded Expenses" value={formatGhs(ov.recordedExpensesPesewas)} change={cmp.get("recordedExpensesPesewas")} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Revenue over time</h2><div className="mt-4"><Bars rows={analytics?.series || []} valueKey="revenuePesewas" labelKey="period" money /></div></section>
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Orders over time</h2><div className="mt-4"><Bars rows={analytics?.series || []} valueKey="orders" labelKey="period" /></div></section>
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Revenue by payment method</h2><div className="mt-4"><Bars rows={analytics?.byPaymentMethod || []} valueKey="revenuePesewas" labelKey="method" money /></div></section>
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Revenue by fulfilment</h2><div className="mt-4"><Bars rows={analytics?.byFulfilment || []} valueKey="revenuePesewas" labelKey="fulfilmentType" money /></div></section>
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Revenue by category</h2><div className="mt-4"><Bars rows={analytics?.byCategory || []} valueKey="revenuePesewas" labelKey="category" money /></div></section>
            <section className="rounded-2xl border border-black/10 bg-white p-5"><h2 className="font-semibold">Revenue by product</h2><div className="mt-4"><Bars rows={analytics?.byProduct || []} valueKey="revenuePesewas" labelKey="product" money /></div></section>
          </div>

          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold">Promotion & discount impact</h2>
            <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Orders</th><th className="py-2 pr-3">Discount</th><th className="py-2">Revenue</th></tr></thead><tbody>
              {(analytics?.discountImpact||[]).length===0 ? <tr><td colSpan={4} className="py-3 text-brand-black/80">No discount impact in period.</td></tr> : analytics.discountImpact.map((r:any,i:number)=><tr key={i} className="border-b border-black/5"><td className="py-2 pr-3">{r.name}</td><td className="py-2 pr-3">{r.orders}</td><td className="py-2 pr-3">{formatGhs(r.discountPesewas)}</td><td className="py-2">{formatGhs(r.revenuePesewas)}</td></tr>)}
            </tbody></table></div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold">Profit & loss overview</h2>
            <p className="mt-1 text-xs text-brand-black/80">Calculated from actual recorded orders, payments, refunds, delivery fees, and recorded expenses. Estimated operating profit excludes unrecorded costs (e.g. COGS) unless recorded as expenses.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              {[["Gross sales", ov.grossSalesPesewas],["Discounts", -ov.discountsGrantedPesewas],["Refunds", -ov.refundTotalsPesewas],["Delivery revenue", ov.deliveryFeesCollectedPesewas],["Net sales", ov.netSalesPesewas],["Total revenue (charged)", ov.totalRevenuePesewas],["Recorded expenses", -ov.recordedExpensesPesewas],["Estimated operating profit", ov.estimatedOperatingProfitPesewas]].map(([l,v]:any)=>(
                <div key={l} className="rounded-xl bg-black/[0.03] p-3"><div className="text-brand-black/80">{l}</div><div className={`mt-1 font-semibold ${Number(v)<0?"text-red-700":"text-brand-black"}`}>{Number(v)<0?`- ${formatGhs(Math.abs(Number(v)))}`:formatGhs(Number(v))}</div></div>
              ))}
            </div>
          </section>
        </>}
      </>}

      {tab === "transactions" && <section className="rounded-2xl border border-black/10 bg-white p-5">
        <div className="flex flex-wrap gap-3">
          <Input placeholder="Search ref/customer" value={txSearch} onChange={e=>setTxSearch(e.target.value)} />
          <select value={txStatus} onChange={e=>setTxStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2 text-sm"><option value="">All statuses</option>{["PENDING","SUCCESS","FAILED","ABANDONED"].map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select value={txMethod} onChange={e=>setTxMethod(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2 text-sm"><option value="">All methods</option>{["card","mobile_money","bank_transfer","ussd","qr"].map(s=><option key={s} value={s}>{s}</option>)}</select>
          <Button variant="outline" onClick={()=>void loadTxs(1)}>Search</Button>
        </div>
        <div className="mt-4 overflow-x-auto">
          {txLoading ? <p className="text-sm text-brand-black/75">Loading...</p> : txs.length===0 ? <p className="text-sm text-brand-black/75">No transactions.</p> : (
            <table className="w-full min-w-[900px] text-sm"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="py-2 pr-3">Tx Ref</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Date</th><th className="py-2">Refund</th></tr></thead><tbody>
              {txs.map((t:any,i:number)=><tr key={i} className="border-b border-black/5 cursor-pointer hover:bg-black/[0.02]" onClick={()=>void openTx(t.orderReference)}><td className="py-2 pr-3">{t.transactionReference}</td><td className="py-2 pr-3">{t.orderReference}</td><td className="py-2 pr-3">{t.customer}</td><td className="py-2 pr-3 font-medium">{formatGhs(t.amountPesewas||0)}</td><td className="py-2 pr-3">{t.paymentMethod||"—"}</td><td className="py-2 pr-3">{t.status}</td><td className="py-2 pr-3">{t.paymentDate?new Date(t.paymentDate).toLocaleString():"—"}</td><td className="py-2">{t.refundStatus}</td></tr>)}
            </tbody></table>
          )}
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm"><Button variant="outline" size="sm" disabled={txPage<=1} onClick={()=>void loadTxs(txPage-1)}>Prev</Button><span>Page {txPage} / {Math.max(1, Math.ceil(txTotal/20))}</span><Button variant="outline" size="sm" disabled={txPage>=Math.ceil(txTotal/20)} onClick={()=>void loadTxs(txPage+1)}>Next</Button></div>
        {txDetail && <div className="mt-4 rounded-xl border border-black/10 bg-black/[0.02] p-4 text-sm"><div className="flex justify-between"><h3 className="font-semibold">Transaction detail</h3><button onClick={()=>setTxDetail(null)} className="text-brand-black/80">Close</button></div><pre className="mt-3 whitespace-pre-wrap text-xs text-brand-black/80">{JSON.stringify(txDetail, null, 2)}</pre></div>}
      </section>}

      {tab === "expenses" && <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold">Expenses</h2>
          <div className="mt-4 overflow-x-auto">{expLoading ? <p className="text-sm text-brand-black/75">Loading...</p> : expenses.length===0 ? <p className="text-sm text-brand-black/75">No expenses recorded.</p> : <table className="w-full min-w-[760px] text-sm"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Description</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Status</th><th className="py-2">Actions</th></tr></thead><tbody>{expenses.map((e:any)=><tr key={e.id} className="border-b border-black/5"><td className="py-2 pr-3">{new Date(e.expenseDate).toLocaleDateString()}</td><td className="py-2 pr-3">{e.category.replaceAll("_"," ")}</td><td className="py-2 pr-3">{e.description}</td><td className="py-2 pr-3 font-medium">{formatGhs(e.amountPesewas)}</td><td className="py-2 pr-3">{e.paymentStatus}</td><td className="py-2 flex gap-2"><button className="text-accent text-xs" onClick={()=>{ setEditingExpenseId(e.id); setExpForm({ category:e.category, description:e.description, amountPesewas:String(e.amountPesewas), expenseDate:e.expenseDate.slice(0,10), receiptUrl:e.receiptUrl||"", paymentStatus:e.paymentStatus, vendor:e.vendor||"", notes:e.notes||"" }); }}>Edit</button><button className="text-red-600 text-xs" onClick={()=>void archiveExpense(e.id)}>Archive</button></td></tr>)}</tbody></table>}</div>
        </section>
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold">{editingExpenseId ? "Edit expense" : "Record expense"}</h2>
          <div className="mt-4 space-y-3">
            <label className="block text-sm">Category<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" value={expForm.category} onChange={e=>setExpForm({...expForm, category:e.target.value})}>{["INGREDIENTS_FOOD_SUPPLIES","PACKAGING","STAFF_EXPENSES","UTILITIES","DELIVERY_TRANSPORTATION","EQUIPMENT_MAINTENANCE","MARKETING","RENT","OTHER"].map(c=><option key={c} value={c}>{c.replaceAll("_"," ")}</option>)}</select></label>
            <Input label="Description" value={expForm.description} onChange={e=>setExpForm({...expForm, description:e.target.value})} />
            <Input label="Amount (pesewas)" type="number" value={expForm.amountPesewas} onChange={e=>setExpForm({...expForm, amountPesewas:e.target.value})} />
            <label className="block text-sm">Date<input type="date" className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" value={expForm.expenseDate} onChange={e=>setExpForm({...expForm, expenseDate:e.target.value})} /></label>
            <label className="block text-sm">Payment status<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" value={expForm.paymentStatus} onChange={e=>setExpForm({...expForm, paymentStatus:e.target.value})}><option value="UNPAID">UNPAID</option><option value="PAID">PAID</option></select></label>
            <Input label="Vendor (optional)" value={expForm.vendor} onChange={e=>setExpForm({...expForm, vendor:e.target.value})} />
            <Input label="Receipt URL (optional)" value={expForm.receiptUrl} onChange={e=>setExpForm({...expForm, receiptUrl:e.target.value})} />
            <label className="block text-sm">Notes<textarea className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" rows={3} value={expForm.notes} onChange={e=>setExpForm({...expForm, notes:e.target.value})} /></label>
            <div className="flex gap-2"><Button onClick={()=>void saveExpense()}>{editingExpenseId?"Update":"Save expense"}</Button>{editingExpenseId && <Button variant="outline" onClick={()=>{ setEditingExpenseId(null); setExpForm({ category: "INGREDIENTS_FOOD_SUPPLIES", description: "", amountPesewas: "", expenseDate: new Date().toISOString().slice(0,10), receiptUrl: "", paymentStatus: "UNPAID", vendor: "", notes: "" }); }}>Cancel</Button>}</div>
          </div>
        </section>
      </div>}

      {tab === "reports" && <section className="rounded-2xl border border-black/10 bg-white p-5">
        <h2 className="font-semibold">Financial reports & exports</h2>
        <p className="mt-1 text-sm text-brand-black/75">Exports respect selected date range and are generated from real persisted records.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ["revenue","Revenue report"],["orders","Orders report"],["payments","Payments report"],["refunds","Refund report"],["expenses","Expenses report"],["profit-loss","Profit & loss summary"],["product-performance","Product performance report"]
          ].map(([type,label])=> (
            <div key={type} className="rounded-xl border border-black/10 p-4">
              <div className="font-medium text-brand-black">{label}</div>
              <div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={()=>exportReport(type,"csv")}>CSV</Button><Button size="sm" variant="outline" onClick={()=>exportReport(type,"xlsx")}>Excel</Button></div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-brand-black/80">PDF branded export is not added in this pass; CSV/Excel exports are available. Excel export uses UTF-8 CSV content for compatibility.</p>
      </section>}
    </div>
  );
}
