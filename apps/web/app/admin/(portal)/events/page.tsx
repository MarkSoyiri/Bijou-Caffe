"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type EventPromotion = {
  enabled: boolean; discountType: "PERCENT" | "FIXED_PESAWAS"; discountValue: number;
  appliesTo: "CATEGORY" | "PRODUCT" | "ALL"; categorySlugs: string[]; productIds: string[];
  offerTitle?: string | null; offerDescription?: string | null; promoCode?: string | null;
};
type EventConfig = any;

const CATEGORIES = ["Food & Dining","Entertainment","Seasonal","Special Event","Announcement","Other"];
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const STATUSES = ["DRAFT","SCHEDULED","PUBLISHED","ARCHIVED"];
const FREQUENCIES = ["EVERY_VISIT","ONCE_PER_SESSION","ONCE_PER_DAY","ONCE_UNTIL_EVENT_ENDS","EVERY_LAUNCH"];

const emptyForm: any = {
  title: "", slug: "", description: "", fullDescription: "", category: "Announcement", image: "", images: "",
  status: "DRAFT", eventType: "ONE_TIME", showOnHomepage: true, showOnSignature: true,
  showAsPopup: true, showAsBanner: false, audience: "HOMEPAGE_ONLY",
  popupStyle: "DEFAULT", ctaShowPill: true, ctaTargetType: "CUSTOM_URL", ctaTargetValue: "",
  ctaTheme: "GREEN",
  popupPriority: 0, displayFrequency: "ONCE_PER_SESSION", displayDelaySeconds: 2, minIntervalMinutes: 0, reappearAfterDismiss: false,
  recurringDays: [] as number[], startDate: "", endDate: "", publishAt: "", unpublishAt: "", timezone: "Africa/Accra",
  startTime: "", endTime: "", ctaLabel: "", ctaHref: "", location: "",
  featuredGames: "", reservationEnabled: false, displayOrder: 0,
  promotionEnabled: false, discountType: "PERCENT", discountValue: 0, appliesTo: "CATEGORY", categorySlugs: "", productIds: "",
  offerTitle: "", offerDescription: "", promoCode: "",
};

function slugify(s: string) { return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function splitCsv(v: string) { return v.split(",").map(s=>s.trim()).filter(Boolean); }
function toLocalInput(iso?: string | null) { if (!iso) return ""; const d = new Date(iso); if (Number.isNaN(d.getTime())) return ""; const pad = (n:number)=>String(n).padStart(2,"0"); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fromLocalInput(v: string) { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString(); }

function toForm(e: any) {
  return {
    ...emptyForm,
    title: e.title || "", slug: e.slug || "", description: e.description || "", fullDescription: e.fullDescription || "",
    category: e.category || "Announcement", image: e.image || "", images: (e.images || []).join(", "),
    status: e.status || (e.enabled ? "PUBLISHED" : "DRAFT"), eventType: e.eventType || "ONE_TIME",
    showOnHomepage: !!e.showOnHomepage, showOnSignature: !!e.showOnSignature, showAsPopup: !!e.showAsPopup, showAsBanner: !!e.showAsBanner,
    popupStyle: e.popupStyle || "DEFAULT", ctaShowPill: e.ctaShowPill !== false, ctaTargetType: e.ctaTargetType || "CUSTOM_URL", ctaTargetValue: e.ctaTargetValue || "",
    ctaTheme: e.ctaTheme || "GREEN",
    audience: e.audience || "HOMEPAGE_ONLY", popupPriority: e.popupPriority ?? 0, displayFrequency: e.displayFrequency || "ONCE_PER_SESSION",
    displayDelaySeconds: e.displayDelaySeconds ?? 2, minIntervalMinutes: e.minIntervalMinutes ?? 0, reappearAfterDismiss: !!e.reappearAfterDismiss,
    recurringDays: Array.isArray(e.recurringDays) ? e.recurringDays : (e.recurringDay !== null && e.recurringDay !== undefined ? [e.recurringDay] : []),
    startDate: e.startDate ? e.startDate.slice(0,10) : "", endDate: e.endDate ? e.endDate.slice(0,10) : "",
    publishAt: toLocalInput(e.publishAt), unpublishAt: toLocalInput(e.unpublishAt), timezone: e.timezone || "Africa/Accra",
    startTime: e.startTime || "", endTime: e.endTime || "", ctaLabel: e.ctaLabel || "", ctaHref: e.ctaHref || e.ctaUrl || "", location: e.location || "",
    featuredGames: (e.featuredGames || []).join(", "), reservationEnabled: !!e.reservationEnabled, displayOrder: e.displayOrder ?? 0,
    promotionEnabled: !!e.promotion?.enabled, discountType: e.promotion?.discountType || "PERCENT", discountValue: e.promotion?.discountValue ?? 0,
    appliesTo: e.promotion?.appliesTo || "CATEGORY", categorySlugs: (e.promotion?.categorySlugs || []).join(", "), productIds: (e.promotion?.productIds || []).join(", "),
    offerTitle: e.promotion?.offerTitle || "", offerDescription: e.promotion?.offerDescription || "", promoCode: e.promotion?.promoCode || "",
  };
}

function toPayload(f: any) {
  return {
    title: f.title.trim(), slug: f.slug.trim(), description: f.description.trim() || null, fullDescription: f.fullDescription.trim() || null,
    category: f.category || null, image: f.image.trim() || null, images: splitCsv(f.images),
    enabled: f.status === "PUBLISHED", status: f.status, eventType: f.eventType,
    showOnHomepage: !!f.showOnHomepage, showOnSignature: !!f.showOnSignature, showAsPopup: !!f.showAsPopup, showAsBanner: !!f.showAsBanner,
    audience: f.audience || "HOMEPAGE_ONLY", popupStyle: f.popupStyle || "DEFAULT", ctaShowPill: !!f.ctaShowPill, ctaTargetType: f.ctaTargetType || "CUSTOM_URL", ctaTargetValue: f.ctaTargetValue?.trim() || null,
    ctaTheme: f.ctaTheme || "GREEN",
    popupPriority: Number(f.popupPriority) || 0, displayFrequency: f.displayFrequency,
    displayDelaySeconds: Number(f.displayDelaySeconds) || 0, minIntervalMinutes: Number(f.minIntervalMinutes) || 0, reappearAfterDismiss: !!f.reappearAfterDismiss,
    recurringDays: f.eventType === "RECURRING" ? f.recurringDays : [], recurringDay: f.eventType === "RECURRING" && f.recurringDays.length ? f.recurringDays[0] : null,
    startDate: f.startDate ? new Date(f.startDate).toISOString() : null, endDate: f.endDate ? new Date(f.endDate).toISOString() : null,
    publishAt: fromLocalInput(f.publishAt), unpublishAt: fromLocalInput(f.unpublishAt), timezone: f.timezone || "Africa/Accra",
    startTime: f.startTime || null, endTime: f.endTime || null, ctaLabel: f.ctaLabel.trim() || null, ctaHref: f.ctaHref.trim() || null, ctaUrl: f.ctaHref.trim() || null,
    location: f.location.trim() || null, featuredGames: splitCsv(f.featuredGames), reservationEnabled: !!f.reservationEnabled, displayOrder: Number(f.displayOrder) || 0,
    promotion: {
      enabled: !!f.promotionEnabled, discountType: f.discountType, discountValue: Number(f.discountValue) || 0, appliesTo: f.appliesTo,
      categorySlugs: splitCsv(f.categorySlugs), productIds: splitCsv(f.productIds),
      offerTitle: f.offerTitle.trim() || null, offerDescription: f.offerDescription.trim() || null, promoCode: f.promoCode.trim() || null,
    },
  };
}

async function uploadImage(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  const res = await fetch(`${base}/admin/media/upload`, { method: "POST", body: fd, credentials: "include" });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(data?.error?.message || "Upload failed");
  return data.data?.url || data.data?.file?.url || data.data?.path || "";
}

export default function AdminEventsPage() {
  const { push } = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [q, setQ] = useState(""); const [statusFilter, setStatusFilter] = useState(""); const [categoryFilter, setCategoryFilter] = useState("");
  const [preview, setPreview] = useState<any | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [e, s] = await Promise.all([apiFetch<any>("/admin/events"), apiFetch<any>("/admin/events/stats").catch(()=>null)]);
      setEvents(e.events || []); if (s?.stats) setStats(s.stats);
    } catch (err: any) { push(err?.message || "Failed to load events", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []); // eslint-disable-line

  function set<K extends string>(k: K, v: any) { setForm((p: any) => ({ ...p, [k]: v, ...(k === "title" && !editingId ? { slug: slugify(String(v)) } : {}) })); }
  function startCreate() { setEditingId(null); setForm(emptyForm); setPreview(null); }
  function startEdit(ev: any) { setEditingId(ev.id); setForm(toForm(ev)); setPreview(ev); }

  async function save() {
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editingId) { await apiFetch(`/admin/events/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) }); push("Event updated", "success"); }
      else { await apiFetch("/admin/events", { method: "POST", body: JSON.stringify(payload) }); push("Event created", "success"); }
      startCreate(); await load();
    } catch (err: any) { push(err?.message || "Failed to save event", "error"); }
    finally { setSaving(false); }
  }

  async function remove(id: string) { if (!confirm("Delete this event?")) return; try { await apiFetch(`/admin/events/${id}`, { method: "DELETE" }); push("Event deleted","success"); if (editingId===id) startCreate(); await load(); } catch (err:any){ push(err?.message||"Delete failed","error"); } }
  async function duplicate(id: string) { try { await apiFetch(`/admin/events/${id}/duplicate`, { method:"POST" }); push("Event duplicated as draft","success"); await load(); } catch(err:any){ push(err?.message||"Duplicate failed","error"); } }
  async function quickStatus(ev:any, status:string) { try { await apiFetch(`/admin/events/${ev.id}`, { method:"PATCH", body: JSON.stringify({ status, enabled: status==="PUBLISHED" }) }); push("Status updated","success"); await load(); } catch(err:any){ push(err?.message||"Update failed","error"); } }

  async function onImageFile(file?: File | null) {
    if (!file) return;
    try { const url = await uploadImage(file); if (url) set("image", url); push("Image uploaded","success"); } catch(err:any){ push(err?.message||"Upload failed","error"); }
  }

  const filtered = useMemo(() => events.filter((e) => {
    const s = q.trim().toLowerCase();
    if (statusFilter && (e.status || (e.enabled?"PUBLISHED":"DRAFT")) !== statusFilter) return false;
    if (categoryFilter && (e.category || "") !== categoryFilter) return false;
    if (s && !`${e.title} ${e.slug} ${e.description||""} ${e.category||""}`.toLowerCase().includes(s)) return false;
    return true;
  }), [events, q, statusFilter, categoryFilter]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Events & Promotions</h1>
          <p className="mt-2 text-sm text-brand-black/75">Manage promotional popups, scheduled announcements, and event campaigns.</p>
        </div>
        <Button onClick={startCreate}>New event</Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[ ["Total",stats?.total],["Published",stats?.published],["Scheduled",stats?.scheduled],["Drafts",stats?.draft],["Archived",stats?.archived],["Impressions",stats?.impressions],["CTA clicks",stats?.ctaClicks] ].map(([k,v]:any)=>(
          <div key={k} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">{k}</p><p className="mt-2 font-display text-3xl">{v ?? "—"}</p></div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search events..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All statuses</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
        <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All categories</option>{CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}</select>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_460px]">
        <section className="rounded-2xl border border-black/10 bg-white p-5 overflow-x-auto">
          {loading ? <p className="text-sm text-brand-black/75">Loading...</p> : filtered.length === 0 ? <p className="text-sm text-brand-black/75">No events found.</p> : (
            <table className="w-full min-w-[900px] text-sm"><thead><tr className="text-left border-b border-black/10 text-brand-black/80"><th className="p-3">Event</th><th className="p-3">Schedule</th><th className="p-3">Popup</th><th className="p-3">Analytics</th><th className="p-3">Actions</th></tr></thead><tbody>
              {filtered.map((ev)=>{ const status = ev.status || (ev.enabled?"PUBLISHED":"DRAFT"); return (
                <tr key={ev.id} className="border-b border-black/5 align-top">
                  <td className="p-3"><div className="font-medium">{ev.title}</div><div className="text-xs text-brand-black/80">{ev.category || "—"} · {status}</div></td>
                  <td className="p-3 text-xs text-brand-black/80">{ev.eventType === "RECURRING" ? `Recurring: ${(ev.recurringDays||[]).map((d:number)=>DAYS[d]).join(", ")||"—"}` : (ev.startDate ? new Date(ev.startDate).toLocaleDateString() : "One-time / not set")}{ev.startTime ? ` · ${ev.startTime}${ev.endTime?`-${ev.endTime}`:""}`:""}</td>
                  <td className="p-3 text-xs text-brand-black/80">{ev.showAsPopup ? `Yes · ${ev.displayFrequency || ""} · P${ev.popupPriority ?? 0}` : "No"}</td>
                  <td className="p-3 text-xs text-brand-black/80">{ev.analytics?.impressions ?? 0} imp · {ev.analytics?.ctaClicks ?? 0} clicks</td>
                  <td className="p-3"><div className="flex flex-wrap gap-2 text-xs"><button className="text-accent" onClick={()=>startEdit(ev)}>Edit</button><button onClick={()=>duplicate(ev.id)}>Duplicate</button><button onClick={()=>quickStatus(ev,status==="PUBLISHED"?"DRAFT":"PUBLISHED")}>{status==="PUBLISHED"?"Unpublish":"Publish"}</button><button onClick={()=>quickStatus(ev,"ARCHIVED")}>Archive</button><button className="text-red-600" onClick={()=>remove(ev.id)}>Delete</button></div></td>
                </tr>
              );})}
            </tbody></table>
          )}
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4 max-h-[85vh] overflow-y-auto">
          <h2 className="font-semibold">{editingId ? "Edit event" : "Create event"}</h2>
          <Input label="Title" value={form.title} onChange={e=>set("title", e.target.value)} />
          <Input label="Slug" value={form.slug} onChange={e=>set("slug", e.target.value)} />
          <label className="block text-sm">Category<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.category} onChange={e=>set("category",e.target.value)}>{CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
          <label className="block text-sm">Description<textarea className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" rows={3} value={form.description} onChange={e=>set("description",e.target.value)} /></label>
          <label className="block text-sm">Full description<textarea className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" rows={4} value={form.fullDescription} onChange={e=>set("fullDescription",e.target.value)} /></label>
          <Input label="Image URL" value={form.image} onChange={e=>set("image",e.target.value)} />
          <label className="block text-sm">Upload image<input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={e=>void onImageFile(e.target.files?.[0])} /></label>
          {form.image && <img src={form.image} alt="Preview" className="w-full rounded-xl border border-black/10 object-cover max-h-48" />}

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">Status<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.status} onChange={e=>set("status",e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
            <label className="block text-sm">Event type<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.eventType} onChange={e=>set("eventType",e.target.value)}><option value="ONE_TIME">One-time</option><option value="RECURRING">Recurring</option></select></label>
          </div>
          {form.eventType==="RECURRING" && <div className="text-sm"><p className="mb-2 font-medium">Recurring days</p><div className="flex flex-wrap gap-2">{DAYS.map((d,i)=><label key={d} className="flex items-center gap-1 text-xs"><input type="checkbox" checked={form.recurringDays.includes(i)} onChange={e=>set("recurringDays", e.target.checked ? [...form.recurringDays,i] : form.recurringDays.filter((x:number)=>x!==i))} />{d.slice(0,3)}</label>)}</div></div>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start date" type="date" value={form.startDate} onChange={e=>set("startDate",e.target.value)} />
            <Input label="End date" type="date" value={form.endDate} onChange={e=>set("endDate",e.target.value)} />
            <Input label="Start time" type="time" value={form.startTime} onChange={e=>set("startTime",e.target.value)} />
            <Input label="End time" type="time" value={form.endTime} onChange={e=>set("endTime",e.target.value)} />
            <Input label="Publish at" type="datetime-local" value={form.publishAt} onChange={e=>set("publishAt",e.target.value)} />
            <Input label="Unpublish at" type="datetime-local" value={form.unpublishAt} onChange={e=>set("unpublishAt",e.target.value)} />
          </div>
          <Input label="Timezone" value={form.timezone} onChange={e=>set("timezone",e.target.value)} />
          <Input label="Location" value={form.location} onChange={e=>set("location",e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="CTA label" value={form.ctaLabel} onChange={e=>set("ctaLabel",e.target.value)} />
            <Input label="CTA URL" value={form.ctaHref} onChange={e=>set("ctaHref",e.target.value)} />
          </div>

          <div className="border-t border-black/10 pt-4 space-y-3">
            <p className="font-medium text-sm">Popup display</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.showAsPopup} onChange={e=>set("showAsPopup",e.target.checked)} /> Show as popup</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.showAsBanner} onChange={e=>set("showAsBanner",e.target.checked)} /> Show as homepage banner (flag)</label>
            <label className="block text-sm">Popup style
              <select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.popupStyle} onChange={e=>set("popupStyle",e.target.value)}>
                <option value="DEFAULT">Default card</option>
                <option value="OVERLAY_BANNER_ALERT">Overlay Banner Alert</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.reappearAfterDismiss} onChange={e=>set("reappearAfterDismiss",e.target.checked)} /> Reappear after dismissal</label>
            <label className="block text-sm">Audience<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.audience} onChange={e=>set("audience",e.target.value)}><option value="HOMEPAGE_ONLY">Homepage only</option><option value="ALL_CUSTOMER_PAGES">All customer pages</option><option value="MENU_ONLY">Menu page only</option></select></label>
            <label className="block text-sm">Display frequency<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.displayFrequency} onChange={e=>set("displayFrequency",e.target.value)}>{FREQUENCIES.map(f=><option key={f} value={f}>{f.replaceAll("_"," ")}</option>)}</select></label>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Priority" type="number" value={form.popupPriority} onChange={e=>set("popupPriority",Number(e.target.value))} />
              <Input label="Delay (s)" type="number" value={form.displayDelaySeconds} onChange={e=>set("displayDelaySeconds",Number(e.target.value))} />
              <Input label="Min interval (min)" type="number" value={form.minIntervalMinutes} onChange={e=>set("minIntervalMinutes",Number(e.target.value))} />
            </div>
            <div className="border-t border-black/10 pt-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-black/80">CTA / Target</p>
              <Input label="CTA label (default ORDER NOW)" value={form.ctaLabel} onChange={e=>set("ctaLabel",e.target.value)} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.ctaShowPill} onChange={e=>set("ctaShowPill",e.target.checked)} /> Show pill CTA button</label>
              <label className="block text-sm">CTA target type
                <select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.ctaTargetType} onChange={e=>set("ctaTargetType",e.target.value)}>
                  <option value="CUSTOM_URL">Custom URL/path</option>
                  <option value="MENU_ITEM">Menu item (ID)</option>
                  <option value="CATEGORY">Menu category (slug)</option>
                  <option value="RESERVATIONS">Reservations page</option>
                  <option value="EVENT_PAGE">Event page (slug)</option>
                  <option value="NONE">None</option>
                </select>
              </label>
              {form.ctaTargetType !== "NONE" && form.ctaTargetType !== "RESERVATIONS" && (
                <Input label={form.ctaTargetType === "CUSTOM_URL" ? "Target URL or path" : "Target value (ID/slug)"} value={form.ctaTargetValue} onChange={e=>set("ctaTargetValue",e.target.value)} />
              )}
              <label className="block text-sm">CTA button theme
                <select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.ctaTheme} onChange={e=>set("ctaTheme",e.target.value)}>
                  <option value="GREEN">Green (#7ACD5D)</option>
                  <option value="CREAM">Cream (#E8D8BD)</option>
                  <option value="ESPRESSO">Espresso (#35200F)</option>
                </select>
              </label>
            </div>
          </div>

          <div className="border-t border-black/10 pt-4 space-y-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.promotionEnabled} onChange={e=>set("promotionEnabled",e.target.checked)} /> Promotion enabled</label>
            {form.promotionEnabled && (<>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">Discount type<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.discountType} onChange={e=>set("discountType",e.target.value)}><option value="PERCENT">Percent</option><option value="FIXED_PESAWAS">Fixed pesewas</option></select></label>
                <Input label="Discount value" type="number" value={form.discountValue} onChange={e=>set("discountValue",Number(e.target.value))} />
              </div>
              <Input label="Offer title" value={form.offerTitle} onChange={e=>set("offerTitle",e.target.value)} />
              <Input label="Promo code" value={form.promoCode} onChange={e=>set("promoCode",e.target.value)} />
            </>)}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button onClick={save} disabled={saving}>{saving?"Saving...":editingId?"Update event":"Create event"}</Button>
            {editingId && <Button variant="outline" onClick={startCreate}>Cancel</Button>}
            <Button variant="outline" onClick={()=>setPreview({ ...toPayload(form), id: editingId || "preview", analytics: preview?.analytics })}>Preview</Button>
          </div>
        </section>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={()=>setPreview(null)}>
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-[1.75rem] bg-white text-brand-black shadow-2xl" onClick={e=>e.stopPropagation()}>
            <button onClick={()=>setPreview(null)} className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65 transition" aria-label="Close preview">×</button>
            <div className="relative aspect-[4/4.5] w-full bg-[#111]">
              {(preview.image || form.image) ? <img src={preview.image || form.image} alt="" className="w-full h-full object-cover" /> : <div className="absolute inset-0 bg-gradient-to-br from-[#1f1f1f] to-[#0c0c0c]" />}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/35 to-transparent" />
            </div>
            <div className="px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
              {(preview.category || form.category) && <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">{preview.category || form.category}</p>}
              <h3 className="mt-2 font-display text-[2rem] leading-[0.95] tracking-[0.01em] text-brand-black sm:text-[2.3rem]">{preview.title || form.title || "Event title"}</h3>
              <p className="mt-3 text-sm leading-6 text-brand-black/80">{preview.description || form.description || "Event description"}</p>
              {(preview.location || form.location || preview.startTime || form.startTime) && <p className="mt-3 text-xs text-brand-black/80">{[preview.startDate || form.startDate, (preview.startTime||form.startTime) ? `${preview.startTime||form.startTime}${(preview.endTime||form.endTime)?` - ${preview.endTime||form.endTime}`:""}` : null, preview.location || form.location].filter(Boolean).join(" · ")}</p>}
              <div className="mt-6 flex flex-col gap-3">
                <div className="inline-flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-white">{preview.ctaLabel || form.ctaLabel || "Learn more"}</div>
                <div className="inline-flex w-full items-center justify-center rounded-full border border-black/15 px-6 py-3 text-sm font-semibold text-brand-black/80">Maybe later</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
