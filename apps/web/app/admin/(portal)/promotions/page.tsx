"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type PromotionStatus = "DRAFT" | "SCHEDULED" | "ACTIVE" | "EXPIRED" | "DISABLED" | "ARCHIVED";
type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_DELIVERY";
type Scope = "ORDER" | "PRODUCT" | "CATEGORY";
type Fulfilment = "ALL" | "DELIVERY" | "PICKUP";

type Promotion = {
  id: string; name: string; code: string | null; description: string | null; bannerImage: string | null;
  discountType: DiscountType; discountValue: number; maxDiscountPesewas: number | null; minSubtotalPesewas: number;
  scope: Scope; eligibleProductIds: string[]; eligibleCategorySlugs: string[]; excludedProductIds: string[];
  startsAt: string | null; endsAt: string | null; maxRedemptions: number | null; maxRedemptionsPerCustomer: number | null;
  newCustomersOnly: boolean; firstOrderOnly: boolean; fulfilmentType: Fulfilment; isAutomatic: boolean;
  canCombineWithOtherPromotions: boolean; canCombineWithEventDiscounts: boolean; status: PromotionStatus; usageCount: number;
  createdAt: string; updatedAt: string;
};
type Redemption = { id: string; orderReference: string | null; codeUsed: string | null; discountPesewas: number; status: string; createdAt: string; customerId: string | null };
type Analytics = { totalSuccessfulRedemptions: number; pendingReservations: number; failedOrReleased: number; totalDiscountGrantedPesewas: number; remainingCapacity: number | null; recentRedemptions: Redemption[]; redemptionsByDate: Array<{ date: string; count: number; discountPesewas: number }> };

const empty = {
  name: "", code: "", description: "", bannerImage: "", discountType: "PERCENTAGE" as DiscountType, discountValue: 10,
  maxDiscountPesewas: "", minSubtotalPesewas: 0, scope: "ORDER" as Scope, eligibleProductIds: "", eligibleCategorySlugs: "", excludedProductIds: "",
  startsAt: "", endsAt: "", maxRedemptions: "", maxRedemptionsPerCustomer: "", newCustomersOnly: false, firstOrderOnly: false,
  fulfilmentType: "ALL" as Fulfilment, isAutomatic: false, canCombineWithOtherPromotions: false, canCombineWithEventDiscounts: true, status: "DRAFT" as PromotionStatus,
};

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromLocalInput(v: string) { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString(); }
function splitCsv(v: string) { return v.split(",").map((s) => s.trim()).filter(Boolean); }
function toForm(p: Promotion) {
  return {
    name: p.name, code: p.code ?? "", description: p.description ?? "", bannerImage: p.bannerImage ?? "", discountType: p.discountType, discountValue: p.discountValue,
    maxDiscountPesewas: p.maxDiscountPesewas === null ? "" : String(p.maxDiscountPesewas), minSubtotalPesewas: p.minSubtotalPesewas,
    scope: p.scope, eligibleProductIds: p.eligibleProductIds.join(", "), eligibleCategorySlugs: p.eligibleCategorySlugs.join(", "), excludedProductIds: p.excludedProductIds.join(", "),
    startsAt: toLocalInput(p.startsAt), endsAt: toLocalInput(p.endsAt), maxRedemptions: p.maxRedemptions === null ? "" : String(p.maxRedemptions),
    maxRedemptionsPerCustomer: p.maxRedemptionsPerCustomer === null ? "" : String(p.maxRedemptionsPerCustomer),
    newCustomersOnly: p.newCustomersOnly, firstOrderOnly: p.firstOrderOnly, fulfilmentType: p.fulfilmentType, isAutomatic: p.isAutomatic,
    canCombineWithOtherPromotions: p.canCombineWithOtherPromotions, canCombineWithEventDiscounts: p.canCombineWithEventDiscounts, status: p.status,
  };
}
function toPayload(f: typeof empty) {
  return {
    name: f.name.trim(), code: f.code.trim() || null, description: f.description.trim() || null, bannerImage: f.bannerImage.trim() || null,
    discountType: f.discountType, discountValue: Number(f.discountValue) || 0,
    maxDiscountPesewas: f.maxDiscountPesewas === "" ? null : Number(f.maxDiscountPesewas), minSubtotalPesewas: Number(f.minSubtotalPesewas) || 0,
    scope: f.scope, eligibleProductIds: splitCsv(f.eligibleProductIds), eligibleCategorySlugs: splitCsv(f.eligibleCategorySlugs), excludedProductIds: splitCsv(f.excludedProductIds),
    startsAt: fromLocalInput(f.startsAt), endsAt: fromLocalInput(f.endsAt),
    maxRedemptions: f.maxRedemptions === "" ? null : Number(f.maxRedemptions), maxRedemptionsPerCustomer: f.maxRedemptionsPerCustomer === "" ? null : Number(f.maxRedemptionsPerCustomer),
    newCustomersOnly: f.newCustomersOnly, firstOrderOnly: f.firstOrderOnly, fulfilmentType: f.fulfilmentType, isAutomatic: f.isAutomatic,
    canCombineWithOtherPromotions: f.canCombineWithOtherPromotions, canCombineWithEventDiscounts: f.canCombineWithEventDiscounts, status: f.status,
  };
}

function StatusPill({ status }: { status: PromotionStatus }) {
  const cls: Record<PromotionStatus, string> = {
    DRAFT: "bg-bijou-black/10 text-bijou-black/60", SCHEDULED: "bg-amber-100 text-amber-800", ACTIVE: "bg-accent/15 text-accent",
    EXPIRED: "bg-red-100 text-red-700", DISABLED: "bg-bijou-black/10 text-bijou-black/60", ARCHIVED: "bg-bijou-black/10 text-bijou-black/50",
  };
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${cls[status]}`}>{status}</span>;
}

export default function AdminPromotionsPage() {
  const { push } = useToast();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [detail, setDetail] = useState<Promotion | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);

  async function load() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const data = await apiFetch<{ promotions: Promotion[] }>(`/admin/promotions${qs.toString() ? `?${qs}` : ""}`);
      setPromotions(data.promotions);
    } catch (e: any) { push(e?.message || "Failed to load promotions", "error"); }
    finally { setLoading(false); }
  }

  async function loadDetail(id: string) {
    try {
      const [d, a, r] = await Promise.all([
        apiFetch<{ promotion: Promotion }>(`/admin/promotions/${id}`),
        apiFetch<{ analytics: Analytics }>(`/admin/promotions/${id}/analytics`),
        apiFetch<{ redemptions: Redemption[] }>(`/admin/promotions/${id}/redemptions?limit=20`),
      ]);
      setDetail(d.promotion); setAnalytics(a.analytics); setRedemptions(r.redemptions);
    } catch (e: any) { push(e?.message || "Failed to load promotion details", "error"); }
  }

  useEffect(() => { void load(); }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  function update<K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) { setForm((p) => ({ ...p, [key]: value })); }
  function startCreate() { setEditingId(null); setDetail(null); setAnalytics(null); setRedemptions([]); setForm(empty); }
  function startEdit(p: Promotion) { setEditingId(p.id); setForm(toForm(p)); void loadDetail(p.id); }

  async function save() {
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editingId) {
        const data = await apiFetch<{ promotion: Promotion }>(`/admin/promotions/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
        push("Promotion updated", "success"); setDetail(data.promotion); await loadDetail(editingId);
      } else {
        const data = await apiFetch<{ promotion: Promotion }>("/admin/promotions", { method: "POST", body: JSON.stringify(payload) });
        push("Promotion created", "success"); setEditingId(data.promotion.id); setDetail(data.promotion);
      }
      await load();
    } catch (e: any) { push(e?.message || "Failed to save promotion", "error"); }
    finally { setSaving(false); }
  }

  async function action(id: string, act: "activate" | "deactivate" | "archive") {
    if (act === "archive" && !confirm("Archive this promotion? It will no longer be usable.")) return;
    try {
      const data = await apiFetch<{ promotion: Promotion }>(`/admin/promotions/${id}/${act}`, { method: "POST" });
      push(`Promotion ${act}d`, "success");
      if (editingId === id) { setDetail(data.promotion); setForm(toForm(data.promotion)); }
      await load(); if (editingId === id) await loadDetail(id);
    } catch (e: any) { push(e?.message || `Failed to ${act} promotion`, "error"); }
  }

  const filtered = useMemo(() => promotions, [promotions]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-bijou-black/50">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-bijou-black">Promotions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-bijou-black/65">Create, schedule, and track discount campaigns. Discounts are validated server-side at checkout.</p>
        </div>
        <Button onClick={startCreate}>New promotion</Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Input placeholder="Search name or code" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="rounded-xl border border-bijou-cream/80 bg-white px-3 py-2 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {["DRAFT","SCHEDULED","ACTIVE","EXPIRED","DISABLED","ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button variant="outline" onClick={() => void load()}>Search</Button>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_460px]">
        <section className="rounded-2xl border border-bijou-cream/70 bg-white p-5 shadow-sm">
          <h2 className="font-display text-2xl text-bijou-black">All promotions</h2>
          {loading ? <p className="mt-4 text-sm text-bijou-black/60">Loading...</p> : filtered.length === 0 ? <p className="mt-4 text-sm text-bijou-black/60">No promotions found.</p> : (
            <div className="mt-4 space-y-3">
              {filtered.map((p) => (
                <button key={p.id} onClick={() => startEdit(p)} className={`w-full rounded-xl border p-4 text-left transition ${editingId === p.id ? "border-accent bg-accent/5" : "border-bijou-cream/70 hover:border-bijou-cream"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-bijou-black">{p.name}</p>
                        <StatusPill status={p.status} />
                        {p.isAutomatic && <span className="rounded-full bg-bijou-cream/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-bijou-black/60">Automatic</span>}
                      </div>
                      <p className="mt-1 text-xs text-bijou-black/55">
                        {p.code ? `Code: ${p.code} • ` : ""}{p.discountType === "PERCENTAGE" ? `${p.discountValue}% off` : p.discountType === "FIXED_AMOUNT" ? `${formatGhs(p.discountValue)} off` : "Free delivery"}
                        {" • "}Used {p.usageCount}{p.maxRedemptions ? ` / ${p.maxRedemptions}` : ""}
                      </p>
                    </div>
                    <div className="text-right text-xs text-bijou-black/50">
                      <div>{p.startsAt ? new Date(p.startsAt).toLocaleDateString() : "No start"}</div>
                      <div>{p.endsAt ? new Date(p.endsAt).toLocaleDateString() : "No expiry"}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-bijou-cream/70 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl text-bijou-black">{editingId ? "Edit promotion" : "New promotion"}</h2>
            {editingId && <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => void action(editingId, "activate")}>Activate</Button>
              <Button size="sm" variant="outline" onClick={() => void action(editingId, "deactivate")}>Deactivate</Button>
              <Button size="sm" variant="outline" onClick={() => void action(editingId, "archive")}>Archive</Button>
            </div>}
          </div>

          <div className="mt-4 space-y-3">
            <Input label="Name" value={form.name} onChange={(e) => update("name", e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Promo code" value={form.code} onChange={(e) => update("code", e.target.value.toUpperCase())} disabled={form.isAutomatic} />
              <label className="flex items-end gap-2 pb-2 text-sm text-bijou-black/70"><input type="checkbox" checked={form.isAutomatic} onChange={(e) => update("isAutomatic", e.target.checked)} /> Automatic campaign</label>
            </div>
            <label className="block text-sm text-bijou-black/70">Description<textarea className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.description} onChange={(e) => update("description", e.target.value)} rows={2} /></label>
            <Input label="Banner image URL" value={form.bannerImage} onChange={(e) => update("bannerImage", e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-bijou-black/70">Discount type<select className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.discountType} onChange={(e) => update("discountType", e.target.value as DiscountType)}><option value="PERCENTAGE">Percentage</option><option value="FIXED_AMOUNT">Fixed amount (pesewas)</option><option value="FREE_DELIVERY">Free delivery</option></select></label>
              <Input label={form.discountType === "PERCENTAGE" ? "Discount (%)" : form.discountType === "FIXED_AMOUNT" ? "Discount (pesewas)" : "Value (ignored)"} type="number" value={form.discountValue} onChange={(e) => update("discountValue", Number(e.target.value))} disabled={form.discountType === "FREE_DELIVERY"} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Max discount (pesewas)" type="number" value={form.maxDiscountPesewas} onChange={(e) => update("maxDiscountPesewas", e.target.value)} />
              <Input label="Min subtotal (pesewas)" type="number" value={form.minSubtotalPesewas} onChange={(e) => update("minSubtotalPesewas", Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-bijou-black/70">Scope<select className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.scope} onChange={(e) => update("scope", e.target.value as Scope)}><option value="ORDER">Order</option><option value="PRODUCT">Specific products</option><option value="CATEGORY">Specific categories</option></select></label>
              <label className="block text-sm text-bijou-black/70">Fulfilment<select className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.fulfilmentType} onChange={(e) => update("fulfilmentType", e.target.value as Fulfilment)}><option value="ALL">All</option><option value="DELIVERY">Delivery only</option><option value="PICKUP">Pickup only</option></select></label>
            </div>
            <Input label="Eligible product IDs (comma-separated)" value={form.eligibleProductIds} onChange={(e) => update("eligibleProductIds", e.target.value)} />
            <Input label="Eligible category slugs (comma-separated)" value={form.eligibleCategorySlugs} onChange={(e) => update("eligibleCategorySlugs", e.target.value)} />
            <Input label="Excluded product IDs (comma-separated)" value={form.excludedProductIds} onChange={(e) => update("excludedProductIds", e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-bijou-black/70">Start<input type="datetime-local" className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.startsAt} onChange={(e) => update("startsAt", e.target.value)} /></label>
              <label className="block text-sm text-bijou-black/70">End<input type="datetime-local" className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.endsAt} onChange={(e) => update("endsAt", e.target.value)} /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Max total redemptions" type="number" value={form.maxRedemptions} onChange={(e) => update("maxRedemptions", e.target.value)} />
              <Input label="Max per customer" type="number" value={form.maxRedemptionsPerCustomer} onChange={(e) => update("maxRedemptionsPerCustomer", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm text-bijou-black/70">
              <label className="flex gap-2"><input type="checkbox" checked={form.newCustomersOnly} onChange={(e) => update("newCustomersOnly", e.target.checked)} /> New customers only</label>
              <label className="flex gap-2"><input type="checkbox" checked={form.firstOrderOnly} onChange={(e) => update("firstOrderOnly", e.target.checked)} /> First order only</label>
              <label className="flex gap-2"><input type="checkbox" checked={form.canCombineWithOtherPromotions} onChange={(e) => update("canCombineWithOtherPromotions", e.target.checked)} /> Combine with promos</label>
              <label className="flex gap-2"><input type="checkbox" checked={form.canCombineWithEventDiscounts} onChange={(e) => update("canCombineWithEventDiscounts", e.target.checked)} /> Combine with events</label>
            </div>
            <label className="block text-sm text-bijou-black/70">Status<select className="mt-1 w-full rounded-xl border border-bijou-cream/80 px-3 py-2 text-sm" value={form.status} onChange={(e) => update("status", e.target.value as PromotionStatus)}>{["DRAFT","SCHEDULED","ACTIVE","EXPIRED","DISABLED","ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            <div className="flex gap-2 pt-2">
              <Button onClick={() => void save()} disabled={saving}>{saving ? "Saving..." : editingId ? "Update promotion" : "Create promotion"}</Button>
              <Button variant="outline" onClick={startCreate}>Clear</Button>
            </div>
          </div>

          {detail && analytics && (
            <div className="mt-8 border-t border-bijou-cream/70 pt-6">
              <h3 className="font-display text-xl text-bijou-black">Performance</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-bijou-cream/20 p-3"><div className="text-bijou-black/50">Successful redemptions</div><div className="text-lg font-semibold text-bijou-black">{analytics.totalSuccessfulRedemptions}</div></div>
                <div className="rounded-xl bg-bijou-cream/20 p-3"><div className="text-bijou-black/50">Pending reservations</div><div className="text-lg font-semibold text-bijou-black">{analytics.pendingReservations}</div></div>
                <div className="rounded-xl bg-bijou-cream/20 p-3"><div className="text-bijou-black/50">Failed/released</div><div className="text-lg font-semibold text-bijou-black">{analytics.failedOrReleased}</div></div>
                <div className="rounded-xl bg-bijou-cream/20 p-3"><div className="text-bijou-black/50">Discount granted</div><div className="text-lg font-semibold text-bijou-black">{formatGhs(analytics.totalDiscountGrantedPesewas)}</div></div>
                <div className="rounded-xl bg-bijou-cream/20 p-3 col-span-2"><div className="text-bijou-black/50">Remaining capacity</div><div className="text-lg font-semibold text-bijou-black">{analytics.remainingCapacity === null ? "Unlimited" : analytics.remainingCapacity}</div></div>
              </div>
              <h4 className="mt-5 text-sm font-semibold text-bijou-black">Recent redemptions</h4>
              <div className="mt-2 space-y-2">
                {redemptions.length === 0 ? <p className="text-xs text-bijou-black/50">No redemptions yet.</p> : redemptions.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border border-bijou-cream/60 px-3 py-2 text-xs">
                    <div><div className="font-medium text-bijou-black">{r.orderReference || "No order"}</div><div className="text-bijou-black/50">{new Date(r.createdAt).toLocaleString()} {r.codeUsed ? `• ${r.codeUsed}` : ""}</div></div>
                    <div className="text-right"><div className="font-semibold text-bijou-black">{formatGhs(r.discountPesewas)}</div><div className="text-bijou-black/50">{r.status}</div></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
