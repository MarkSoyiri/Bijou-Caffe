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

function discountLabel(p: Pick<Promotion, "discountType" | "discountValue">) {
  if (p.discountType === "PERCENTAGE") return `${p.discountValue}% off`;
  if (p.discountType === "FIXED_AMOUNT") return `${formatGhs(p.discountValue)} off`;
  return "Free delivery";
}
function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function fmtDateTime(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

function StatusPill({ status }: { status: PromotionStatus }) {
  const cls: Record<PromotionStatus, string> = {
    DRAFT: "bg-black/[0.06] text-black/60", SCHEDULED: "bg-amber-100 text-amber-800", ACTIVE: "bg-emerald-100 text-emerald-800",
    EXPIRED: "bg-red-100 text-red-700", DISABLED: "bg-black/[0.06] text-black/55", ARCHIVED: "bg-black/[0.06] text-black/45",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${cls[status]}`}>{status}</span>;
}

function StatCard({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "accent" | "warn" }) {
  const toneCls = tone === "accent" ? "border-emerald-200 bg-emerald-50/60" : tone === "warn" ? "border-amber-200 bg-amber-50/60" : "border-black/8 bg-white";
  return (
    <div className={`rounded-2xl border p-4 ${toneCls}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-black/45">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-brand-black">{value}</p>
      {hint ? <p className="mt-1 text-xs text-black/50">{hint}</p> : null}
    </div>
  );
}

function ProgressBar({ value, max }: { value: number; max: number | null }) {
  const pct = max && max > 0 ? Math.min(100, (value / max) * 100) : null;
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-black/55">
        <span>{value} used{max ? ` of ${max}` : ""}</span>
        <span>{pct === null ? "Unlimited" : `${Math.round(pct)}%`}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/[0.06]">
        <div className={`h-full rounded-full ${pct !== null && pct >= 90 ? "bg-amber-500" : "bg-accent"}`} style={{ width: `${pct === null ? (value > 0 ? 18 : 0) : Math.max(pct > 0 ? 4 : 0, pct)}%` }} />
      </div>
    </div>
  );
}

function MiniBars({ data }: { data: Array<{ date: string; count: number; discountPesewas: number }> }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const last = data.slice(-14);
  return (
    <div>
      <div className="flex h-36 items-end gap-2">
        {last.length === 0 ? <div className="flex h-full w-full items-center justify-center rounded-xl bg-black/[0.02] text-sm text-black/40">No redemptions yet</div> : last.map((d) => (
          <div key={d.date} className="group flex min-w-0 flex-1 flex-col items-center gap-2">
            <div className="relative flex h-28 w-full items-end justify-center">
              <div className="w-full max-w-[28px] rounded-t-md bg-accent/80 transition group-hover:bg-accent" style={{ height: `${Math.max(6, (d.count / max) * 100)}%` }} title={`${d.date}: ${d.count} redemption(s), ${formatGhs(d.discountPesewas)}`} />
            </div>
            <span className="text-[9px] text-black/35">{d.date.slice(5)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-black/40">Last {Math.min(14, last.length || 14)} active day(s) by successful redemptions.</p>
    </div>
  );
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
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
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
    setAnalyticsLoading(true);
    try {
      const [d, a, r] = await Promise.all([
        apiFetch<{ promotion: Promotion }>(`/admin/promotions/${id}`),
        apiFetch<{ analytics: Analytics }>(`/admin/promotions/${id}/analytics`),
        apiFetch<{ redemptions: Redemption[] }>(`/admin/promotions/${id}/redemptions?limit=20`),
      ]);
      setDetail(d.promotion); setAnalytics(a.analytics); setRedemptions(r.redemptions);
    } catch (e: any) { push(e?.message || "Failed to load promotion details", "error"); }
    finally { setAnalyticsLoading(false); }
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
        push("Promotion created", "success"); setEditingId(data.promotion.id); setDetail(data.promotion); await loadDetail(data.promotion.id);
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

  const summary = useMemo(() => {
    const active = promotions.filter((p) => p.status === "ACTIVE").length;
    const scheduled = promotions.filter((p) => p.status === "SCHEDULED").length;
    const totalUsage = promotions.reduce((s, p) => s + (p.usageCount || 0), 0);
    return { active, scheduled, totalUsage, total: promotions.length };
  }, [promotions]);

  const usageRate = useMemo(() => {
    if (!analytics || !detail) return null;
    const max = detail.maxRedemptions;
    if (!max || max <= 0) return null;
    return Math.round((analytics.totalSuccessfulRedemptions / max) * 100);
  }, [analytics, detail]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/45">Growth</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight text-brand-black">Promotions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-brand-black/60">Create campaigns, control eligibility, and track real redemption performance. Discounts are validated server-side at checkout.</p>
        </div>
        <Button onClick={startCreate} className="rounded-full px-5">New promotion</Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active campaigns" value={String(summary.active)} hint={`${summary.scheduled} scheduled`} tone="accent" />
        <StatCard label="Total promotions" value={String(summary.total)} hint="Across all statuses" />
        <StatCard label="Total redemptions" value={String(summary.totalUsage)} hint="Successful uses recorded" />
        <StatCard label="Selected campaign" value={detail ? discountLabel(detail) : "None"} hint={detail ? detail.name : "Pick a promotion to inspect performance"} tone={detail?.status === "ACTIVE" ? "accent" : "default"} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-black/8 bg-white p-3 shadow-sm">
        <div className="min-w-[220px] flex-1"><Input placeholder="Search name or code" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-brand-black outline-none focus:border-accent/40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {["DRAFT","SCHEDULED","ACTIVE","EXPIRED","DISABLED","ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button variant="outline" onClick={() => void load()} className="rounded-full">Search</Button>
      </div>

      <div className="mt-8 grid gap-6 2xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <section className="rounded-3xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-brand-black">Campaigns</h2>
              <p className="mt-1 text-sm text-brand-black/50">Select a campaign to edit it and view performance.</p>
            </div>
            <span className="rounded-full bg-black/[0.04] px-3 py-1 text-xs font-medium text-black/55">{filteredCountLabel(loading, promotions.length)}</span>
          </div>

          {loading ? <div className="mt-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-2xl bg-black/[0.04]" />)}</div> : promotions.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-black/10 bg-black/[0.015] p-8 text-center">
              <p className="font-medium text-brand-black">No promotions found</p>
              <p className="mt-1 text-sm text-black/50">Create a promotion or adjust your filters.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {promotions.map((p) => {
                const pct = p.maxRedemptions ? Math.min(100, (p.usageCount / p.maxRedemptions) * 100) : null;
                return (
                  <button key={p.id} onClick={() => startEdit(p)} className={`w-full rounded-2xl border p-4 text-left transition ${editingId === p.id ? "border-accent/40 bg-accent/[0.04] shadow-sm" : "border-black/8 bg-white hover:border-black/15 hover:bg-black/[0.01]"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-brand-black">{p.name}</p>
                          <StatusPill status={p.status} />
                          {p.isAutomatic ? <span className="rounded-full bg-black/[0.05] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/50">Automatic</span> : null}
                        </div>
                        <p className="mt-1.5 text-sm text-black/60">
                          <span className="font-medium text-brand-black/80">{discountLabel(p)}</span>
                          {p.code ? <span className="text-black/40"> · Code: </span> : <span className="text-black/40"> · </span>}
                          {p.code ? <span className="font-mono text-[12px] text-brand-black/75">{p.code}</span> : <span className="text-black/45">No code</span>}
                        </p>
                        <p className="mt-1 text-xs text-black/45">{p.scope === "ORDER" ? "Whole order" : p.scope === "PRODUCT" ? "Selected products" : "Selected categories"} · {p.fulfilmentType === "ALL" ? "Delivery & pickup" : p.fulfilmentType === "DELIVERY" ? "Delivery only" : "Pickup only"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-brand-black">{p.usageCount}<span className="text-sm font-normal text-black/35">{p.maxRedemptions ? ` / ${p.maxRedemptions}` : ""}</span></p>
                        <p className="text-[11px] uppercase tracking-[0.12em] text-black/40">Redemptions</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                      <div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                          <div className={`h-full rounded-full ${pct !== null && pct >= 90 ? "bg-amber-500" : "bg-accent/80"}`} style={{ width: `${pct === null ? (p.usageCount > 0 ? 14 : 0) : Math.max(pct > 0 ? 3 : 0, pct)}%` }} />
                        </div>
                        <p className="mt-1.5 text-[11px] text-black/40">{pct === null ? "No redemption cap" : `${Math.round(pct)}% of cap used`}</p>
                      </div>
                      <div className="text-xs text-black/45 sm:text-right">
                        <div>{fmtDate(p.startsAt)} → {fmtDate(p.endsAt)}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-6">
          <div className="rounded-3xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/40">{editingId ? "Manage campaign" : "Create campaign"}</p>
                <h2 className="mt-1 font-display text-2xl text-brand-black">{editingId ? (detail?.name || "Edit promotion") : "New promotion"}</h2>
              </div>
              {editingId ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => void action(editingId, "activate")}>Activate</Button>
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => void action(editingId, "deactivate")}>Deactivate</Button>
                  <Button size="sm" variant="outline" className="rounded-full text-red-700 hover:text-red-700" onClick={() => void action(editingId, "archive")}>Archive</Button>
                </div>
              ) : null}
            </div>

            <div className="mt-5 space-y-5">
              <Section title="Basics">
                <Input label="Name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Weekend Lunch 10%" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Promo code" value={form.code} onChange={(e) => update("code", e.target.value.toUpperCase())} disabled={form.isAutomatic} placeholder="BIJOU10" />
                  <label className="flex items-end gap-2 rounded-xl border border-black/8 bg-black/[0.015] px-3 py-3 text-sm text-brand-black/75">
                    <input type="checkbox" checked={form.isAutomatic} onChange={(e) => update("isAutomatic", e.target.checked)} /> Automatic campaign (no code)
                  </label>
                </div>
                <label className="block text-sm text-brand-black/75">Description<textarea className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.description} onChange={(e) => update("description", e.target.value)} rows={2} placeholder="Customer-facing summary" /></label>
                <Input label="Banner image URL" value={form.bannerImage} onChange={(e) => update("bannerImage", e.target.value)} placeholder="https://..." />
              </Section>

              <Section title="Discount">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm text-brand-black/75">Discount type<select className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.discountType} onChange={(e) => update("discountType", e.target.value as DiscountType)}><option value="PERCENTAGE">Percentage</option><option value="FIXED_AMOUNT">Fixed amount (pesewas)</option><option value="FREE_DELIVERY">Free delivery</option></select></label>
                  <Input label={form.discountType === "PERCENTAGE" ? "Discount (%)" : form.discountType === "FIXED_AMOUNT" ? "Discount (pesewas)" : "Value (ignored)"} type="number" value={form.discountValue} onChange={(e) => update("discountValue", Number(e.target.value))} disabled={form.discountType === "FREE_DELIVERY"} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Max discount (pesewas)" type="number" value={form.maxDiscountPesewas} onChange={(e) => update("maxDiscountPesewas", e.target.value)} />
                  <Input label="Min subtotal (pesewas)" type="number" value={form.minSubtotalPesewas} onChange={(e) => update("minSubtotalPesewas", Number(e.target.value))} />
                </div>
              </Section>

              <Section title="Eligibility">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm text-brand-black/75">Scope<select className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.scope} onChange={(e) => update("scope", e.target.value as Scope)}><option value="ORDER">Whole order</option><option value="PRODUCT">Specific products</option><option value="CATEGORY">Specific categories</option></select></label>
                  <label className="block text-sm text-brand-black/75">Fulfilment<select className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.fulfilmentType} onChange={(e) => update("fulfilmentType", e.target.value as Fulfilment)}><option value="ALL">All</option><option value="DELIVERY">Delivery only</option><option value="PICKUP">Pickup only</option></select></label>
                </div>
                <Input label="Eligible product IDs (comma-separated)" value={form.eligibleProductIds} onChange={(e) => update("eligibleProductIds", e.target.value)} />
                <Input label="Eligible category slugs (comma-separated)" value={form.eligibleCategorySlugs} onChange={(e) => update("eligibleCategorySlugs", e.target.value)} />
                <Input label="Excluded product IDs (comma-separated)" value={form.excludedProductIds} onChange={(e) => update("excludedProductIds", e.target.value)} />
              </Section>

              <Section title="Schedule & limits">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm text-brand-black/75">Start<input type="datetime-local" className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.startsAt} onChange={(e) => update("startsAt", e.target.value)} /></label>
                  <label className="block text-sm text-brand-black/75">End<input type="datetime-local" className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.endsAt} onChange={(e) => update("endsAt", e.target.value)} /></label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Max total redemptions" type="number" value={form.maxRedemptions} onChange={(e) => update("maxRedemptions", e.target.value)} />
                  <Input label="Max per customer" type="number" value={form.maxRedemptionsPerCustomer} onChange={(e) => update("maxRedemptionsPerCustomer", e.target.value)} />
                </div>
                <label className="block text-sm text-brand-black/75">Status<select className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent/40" value={form.status} onChange={(e) => update("status", e.target.value as PromotionStatus)}>{["DRAFT","SCHEDULED","ACTIVE","EXPIRED","DISABLED","ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
              </Section>

              <Section title="Rules">
                <div className="grid gap-2 text-sm text-brand-black/75 sm:grid-cols-2">
                  <label className="flex gap-2"><input type="checkbox" checked={form.newCustomersOnly} onChange={(e) => update("newCustomersOnly", e.target.checked)} /> New customers only</label>
                  <label className="flex gap-2"><input type="checkbox" checked={form.firstOrderOnly} onChange={(e) => update("firstOrderOnly", e.target.checked)} /> First order only</label>
                  <label className="flex gap-2"><input type="checkbox" checked={form.canCombineWithOtherPromotions} onChange={(e) => update("canCombineWithOtherPromotions", e.target.checked)} /> Combine with other promos</label>
                  <label className="flex gap-2"><input type="checkbox" checked={form.canCombineWithEventDiscounts} onChange={(e) => update("canCombineWithEventDiscounts", e.target.checked)} /> Combine with event discounts</label>
                </div>
              </Section>

              <div className="flex flex-wrap gap-2 border-t border-black/8 pt-4">
                <Button onClick={() => void save()} disabled={saving} className="rounded-full px-5">{saving ? "Saving..." : editingId ? "Update promotion" : "Create promotion"}</Button>
                <Button variant="outline" onClick={startCreate} className="rounded-full">Clear</Button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {editingId && (
        <section className="mt-6 rounded-3xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/40">Performance</p>
              <h3 className="mt-1 font-display text-2xl text-brand-black">{detail?.name || "Promotion performance"}</h3>
              <p className="mt-1 text-sm text-black/50">Real redemption and discount impact for this campaign.</p>
            </div>
            {detail ? <StatusPill status={detail.status} /> : null}
          </div>

          {analyticsLoading && !analytics ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[1,2,3,4,5].map(i => <div key={i} className="h-24 animate-pulse rounded-2xl bg-black/[0.04]" />)}</div>
          ) : analytics && detail ? (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard label="Successful redemptions" value={String(analytics.totalSuccessfulRedemptions)} hint="Applied to orders" tone="accent" />
                <StatCard label="Discount granted" value={formatGhs(analytics.totalDiscountGrantedPesewas)} hint="Total value given" />
                <StatCard label="Pending reservations" value={String(analytics.pendingReservations)} hint="In checkout / unpaid window" tone={analytics.pendingReservations > 0 ? "warn" : "default"} />
                <StatCard label="Failed / released" value={String(analytics.failedOrReleased)} hint="Did not convert" />
                <StatCard label="Remaining capacity" value={analytics.remainingCapacity === null ? "Unlimited" : String(analytics.remainingCapacity)} hint={detail.maxRedemptions ? `Cap ${detail.maxRedemptions}` : "No cap set"} />
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <div className="rounded-2xl border border-black/8 bg-black/[0.015] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-brand-black">Redemption usage</h4>
                    {usageRate !== null ? <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${usageRate >= 90 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{usageRate}% used</span> : <span className="text-xs text-black/40">No cap</span>}
                  </div>
                  <div className="mt-4"><ProgressBar value={analytics.totalSuccessfulRedemptions} max={detail.maxRedemptions} /></div>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-white p-3 border border-black/6"><div className="text-black/45 text-xs">Code</div><div className="mt-1 font-mono font-medium text-brand-black">{detail.code || (detail.isAutomatic ? "Automatic" : "—")}</div></div>
                    <div className="rounded-xl bg-white p-3 border border-black/6"><div className="text-black/45 text-xs">Window</div><div className="mt-1 font-medium text-brand-black text-xs">{fmtDate(detail.startsAt)} → {fmtDate(detail.endsAt)}</div></div>
                  </div>
                  <div className="mt-5">
                    <h5 className="text-xs font-semibold uppercase tracking-[0.14em] text-black/45">Redemptions over time</h5>
                    <div className="mt-3"><MiniBars data={analytics.redemptionsByDate || []} /></div>
                  </div>
                </div>

                <div className="rounded-2xl border border-black/8 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-brand-black">Recent redemptions</h4>
                    <span className="text-xs text-black/40">{redemptions.length} shown</span>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-black/8 text-[11px] uppercase tracking-[0.14em] text-black/40">
                          <th className="py-2 pr-3 font-semibold">Order</th>
                          <th className="py-2 pr-3 font-semibold">Date</th>
                          <th className="py-2 pr-3 font-semibold">Status</th>
                          <th className="py-2 text-right font-semibold">Discount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {redemptions.length === 0 ? (
                          <tr><td colSpan={4} className="py-8 text-center text-sm text-black/45">No redemptions yet.</td></tr>
                        ) : redemptions.map((r) => (
                          <tr key={r.id} className="border-b border-black/[0.05] last:border-0">
                            <td className="py-3 pr-3">
                              <div className="font-medium text-brand-black">{r.orderReference || "No order"}</div>
                              <div className="text-[11px] text-black/40">{r.codeUsed ? `Code: ${r.codeUsed}` : "—"}</div>
                            </td>
                            <td className="py-3 pr-3 text-xs text-black/55">{fmtDateTime(r.createdAt)}</td>
                            <td className="py-3 pr-3"><RedemptionStatus status={r.status} /></td>
                            <td className="py-3 text-right font-semibold text-brand-black">{formatGhs(r.discountPesewas)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-black/10 p-8 text-center text-sm text-black/45">Select a promotion to load performance.</div>
          )}
        </section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/7 bg-black/[0.015] p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/45">{title}</h3>
      <div className="mt-3 space-y-3">{children}</div>
    </div>
  );
}

function RedemptionStatus({ status }: { status: string }) {
  const s = status.toUpperCase();
  const cls = s === "APPLIED" || s === "SUCCESSFUL" ? "bg-emerald-100 text-emerald-800"
    : s === "RESERVED" || s === "PENDING" ? "bg-amber-100 text-amber-800"
    : s === "RELEASED" || s === "FAILED" ? "bg-red-100 text-red-700"
    : "bg-black/[0.06] text-black/55";
  return <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${cls}`}>{status}</span>;
}

function filteredCountLabel(loading: boolean, count: number) {
  if (loading) return "Loading...";
  return `${count} campaign${count === 1 ? "" : "s"}`;
}
