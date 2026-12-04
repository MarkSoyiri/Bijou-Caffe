"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Loader2, Plus, Save, Trash2, Eye, EyeOff, Archive } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type Product = {
  id: string; name: string; slug: string; pricePesewas: number; images: string[];
  availability: "AVAILABLE" | "UNAVAILABLE"; signature: boolean; signatureOrder: number;
  isArchived?: boolean; category?: { name: string } | null;
};
type EventConfig = { id: string; title: string; slug: string; enabled: boolean };
type Experience = {
  id: string; title: string; slug: string; description: string | null; detailedDescription: string | null;
  mainImage: string | null; galleryImages: string[]; videoUrl: string | null; displayOrder: number;
  published: boolean; ctaLabel: string | null; ctaHref: string | null; associatedProductIds: string[];
  eventId: string | null; associatedProducts?: Product[]; event?: EventConfig | null;
};

const emptyExp = {
  title: "", slug: "", description: "", detailedDescription: "", mainImage: "", galleryImages: [] as string[],
  videoUrl: "", displayOrder: 0, published: false, ctaLabel: "", ctaHref: "", associatedProductIds: [] as string[], eventId: "",
};

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

async function uploadFile(file: File) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${API_URL}/admin/media/upload`, { method: "POST", body: fd, credentials: "include" });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new ApiClientError(res.status, data?.error?.code ?? "UPLOAD_FAILED", data?.error?.message ?? "Upload failed", data?.error?.details);
  return data.data.media as { url: string; kind: "image" | "video" };
}

export default function AdminSignaturePage() {
  const { push } = useToast();
  const [tab, setTab] = useState<"dishes" | "experiences">("dishes");
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [events, setEvents] = useState<EventConfig[]>([]);
  const [savingDishId, setSavingDishId] = useState<string | null>(null);
  const [dishOrderDirty, setDishOrderDirty] = useState(false);

  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState({ ...emptyExp });
  const [savingExp, setSavingExp] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const signatureProducts = useMemo(
    () => products.filter((p) => p.signature && !p.isArchived).sort((a, b) => a.signatureOrder - b.signatureOrder || a.name.localeCompare(b.name)),
    [products]
  );
  const nonSignatureProducts = useMemo(
    () => products.filter((p) => !p.signature && !p.isArchived).sort((a, b) => a.name.localeCompare(b.name)),
    [products]
  );

  async function loadAll() {
    setLoading(true);
    try {
      const [p, e, ev] = await Promise.all([
        apiFetch<{ products: Product[] }>("/admin/products"),
        apiFetch<{ experiences: Experience[] }>("/admin/experiences"),
        apiFetch<{ events: EventConfig[] }>("/admin/events"),
      ]);
      setProducts(p.products);
      setExperiences(e.experiences);
      setEvents(ev.events);
    } catch (err: any) {
      push(err?.message || "Failed to load signature management", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadAll(); }, []);

  async function patchProduct(id: string, patch: Partial<Product>, msg = "Product updated") {
    setSavingDishId(id);
    try {
      await apiFetch(`/admin/products/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
      push(msg, "success");
      await loadAll();
    } catch (e: any) { push(e?.message || "Update failed", "error"); }
    finally { setSavingDishId(null); }
  }

  function moveDish(index: number, dir: -1 | 1) {
    const arr = [...signatureProducts];
    const target = index + dir;
    if (target < 0 || target >= arr.length) return;
    const tmp = arr[index]; arr[index] = arr[target]; arr[target] = tmp;
    const reordered = arr.map((p, i) => ({ ...p, signatureOrder: i }));
    setProducts((prev) => prev.map((p) => reordered.find((r) => r.id === p.id) ?? p));
    setDishOrderDirty(true);
  }

  async function saveDishOrder() {
    try {
      await apiFetch("/admin/experiences/signature-dishes/reorder", {
        method: "PUT",
        body: JSON.stringify({ items: signatureProducts.map((p, i) => ({ id: p.id, signatureOrder: i, signature: true })) }),
      });
      push("Signature dish order saved", "success");
      setDishOrderDirty(false);
      await loadAll();
    } catch (e: any) { push(e?.message || "Failed to save order", "error"); }
  }

  function startCreateExp() { setEditingExpId(null); setExpForm({ ...emptyExp }); }
  function startEditExp(exp: Experience) {
    setEditingExpId(exp.id);
    setExpForm({
      title: exp.title, slug: exp.slug, description: exp.description ?? "", detailedDescription: exp.detailedDescription ?? "",
      mainImage: exp.mainImage ?? "", galleryImages: exp.galleryImages ?? [], videoUrl: exp.videoUrl ?? "",
      displayOrder: exp.displayOrder ?? 0, published: !!exp.published, ctaLabel: exp.ctaLabel ?? "", ctaHref: exp.ctaHref ?? "",
      associatedProductIds: exp.associatedProductIds ?? [], eventId: exp.eventId ?? "",
    });
  }
  function setExp<K extends keyof typeof emptyExp>(k: K, v: (typeof emptyExp)[K]) { setExpForm((p) => ({ ...p, [k]: v })); }

  function expPayload() {
    return {
      title: expForm.title.trim(), slug: expForm.slug.trim(), description: expForm.description.trim() || null,
      detailedDescription: expForm.detailedDescription.trim() || null, mainImage: expForm.mainImage.trim() || null,
      galleryImages: expForm.galleryImages.filter(Boolean), videoUrl: expForm.videoUrl.trim() || null,
      displayOrder: Number(expForm.displayOrder) || 0, published: !!expForm.published,
      ctaLabel: expForm.ctaLabel.trim() || null, ctaHref: expForm.ctaHref.trim() || null,
      associatedProductIds: expForm.associatedProductIds, eventId: expForm.eventId || null,
    };
  }

  async function saveExp() {
    setSavingExp(true);
    try {
      const payload = expPayload();
      if (editingExpId) {
        await apiFetch(`/admin/experiences/${editingExpId}`, { method: "PATCH", body: JSON.stringify(payload) });
        push("Experience updated", "success");
      } else {
        await apiFetch("/admin/experiences", { method: "POST", body: JSON.stringify(payload) });
        push("Experience created", "success");
      }
      setEditingExpId(null);
      setExpForm({ ...emptyExp });
      await loadAll();
    } catch (e: any) { push(e?.message || "Failed to save experience", "error"); }
    finally { setSavingExp(false); }
  }

  async function togglePublish(exp: Experience) {
    try {
      await apiFetch(`/admin/experiences/${exp.id}/${exp.published ? "unpublish" : "publish"}`, { method: "POST" });
      push(exp.published ? "Experience unpublished" : "Experience published", "success");
      await loadAll();
    } catch (e: any) { push(e?.message || "Failed", "error"); }
  }

  async function archiveExp(exp: Experience) {
    if (!confirm(`Archive "${exp.title}"? It will be hidden from public pages.`)) return;
    try {
      await apiFetch(`/admin/experiences/${exp.id}/archive`, { method: "POST" });
      push("Experience archived", "success");
      if (editingExpId === exp.id) { setEditingExpId(null); setExpForm({ ...emptyExp }); }
      await loadAll();
    } catch (e: any) { push(e?.message || "Failed to archive", "error"); }
  }

  async function onUpload(field: "mainImage" | "gallery" | "video", file: File) {
    setUploading(field);
    try {
      const media = await uploadFile(file);
      if (field === "mainImage") setExp("mainImage", media.url);
      else if (field === "video") setExp("videoUrl", media.url);
      else setExp("galleryImages", [...expForm.galleryImages, media.url]);
      push("Upload complete", "success");
    } catch (e: any) { push(e?.message || "Upload failed", "error"); }
    finally { setUploading(null); }
  }

  function moveExp(index: number, dir: -1 | 1) {
    const arr = [...experiences];
    const target = index + dir;
    if (target < 0 || target >= arr.length) return;
    const tmp = arr[index]; arr[index] = arr[target]; arr[target] = tmp;
    const items = arr.map((e, i) => ({ id: e.id, displayOrder: i }));
    setExperiences(arr.map((e, i) => ({ ...e, displayOrder: i })));
    apiFetch("/admin/experiences/reorder", { method: "PUT", body: JSON.stringify({ items }) })
      .then(() => push("Order updated", "success"))
      .catch((e: any) => { push(e?.message || "Failed to reorder", "error"); void loadAll(); });
  }

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Signature & Experiences</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-brand-black/75">Manage signature dishes, experience gallery content, visibility, and ordering for the public /signature page.</p>
        </div>
        <Link href="/signature" target="_blank" className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 text-sm font-semibold text-brand-black hover:bg-black hover:text-white transition">
          <ExternalLink size={15} /> Preview public page
        </Link>
      </div>

      <div className="mt-6 flex gap-2">
        {(["dishes", "experiences"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t ? "bg-brand-black text-white" : "bg-white border border-black/10 text-brand-black/80 hover:text-brand-black"}`}>
            {t === "dishes" ? "Signature Dishes" : "Experiences & Gallery"}
          </button>
        ))}
      </div>

      {loading ? <p className="mt-8 text-sm text-brand-black/75">Loading...</p> : tab === "dishes" ? (
        <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_360px]">
          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-brand-black">Signature Dishes</h2>
                <p className="text-sm text-brand-black/80">Shown in Signature Dining. Reorder, toggle visibility, or remove from signature.</p>
              </div>
              {dishOrderDirty && <Button size="sm" onClick={saveDishOrder}><Save size={14} className="mr-1" /> Save order</Button>}
            </div>
            <div className="mt-4 space-y-3">
              {signatureProducts.length === 0 ? <p className="text-sm text-brand-black/80">No signature dishes selected.</p> : signatureProducts.map((p, i) => (
                <div key={p.id} className="grid gap-3 rounded-xl border border-black/10 p-4 sm:grid-cols-[72px_1fr_auto] sm:items-center">
                  <div className="h-18 w-18 overflow-hidden rounded-lg bg-black/5" style={{height:72,width:72}}>
                    {p.images[0] ? <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-brand-black">{p.name}</p>
                      <span className="text-xs text-brand-black/80">{p.category?.name || ""}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${p.availability === "AVAILABLE" ? "bg-green-50 text-green-700" : "bg-black/5 text-brand-black/80"}`}>{p.availability}</span>
                    </div>
                    <p className="mt-1 text-sm text-brand-black/75">{formatGhs(p.pricePesewas)}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs">
                      <Link href={`/menu/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-accent hover:underline"><ExternalLink size={12} /> View product</Link>
                      <button type="button" className="text-brand-black/75 hover:text-brand-black" onClick={() => patchProduct(p.id, { availability: p.availability === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE" }, "Availability updated")}>
                        {p.availability === "AVAILABLE" ? "Disable in dining" : "Enable in dining"}
                      </button>
                      <button type="button" className="text-red-600/80 hover:text-red-700" onClick={() => patchProduct(p.id, { signature: false }, "Removed from signature")}>Remove signature</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveDish(i, -1)} className="rounded-md border border-black/10 p-2 hover:bg-black/5 disabled:opacity-30" disabled={i === 0}><ArrowUp size={14} /></button>
                    <button type="button" onClick={() => moveDish(i, 1)} className="rounded-md border border-black/10 p-2 hover:bg-black/5 disabled:opacity-30" disabled={i === signatureProducts.length - 1}><ArrowDown size={14} /></button>
                    {savingDishId === p.id && <Loader2 size={14} className="animate-spin text-brand-black/80" />}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold text-brand-black">Add signature dish</h2>
            <p className="mt-1 text-sm text-brand-black/80">Mark an existing product as signature.</p>
            <div className="mt-4 max-h-[520px] space-y-2 overflow-auto pr-1">
              {nonSignatureProducts.length === 0 ? <p className="text-sm text-brand-black/80">All active products are already signature dishes.</p> : nonSignatureProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-black/8 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-brand-black">{p.name}</p>
                    <p className="text-xs text-brand-black/80">{formatGhs(p.pricePesewas)}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => patchProduct(p.id, { signature: true, signatureOrder: signatureProducts.length }, "Added to signature")}>Add</Button>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_460px]">
          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-brand-black">Experiences</h2>
                <p className="text-sm text-brand-black/80">Gallery cards on the public Signature page.</p>
              </div>
              <Button size="sm" onClick={startCreateExp}><Plus size={14} className="mr-1" /> New experience</Button>
            </div>
            <div className="mt-4 space-y-3">
              {experiences.length === 0 ? <p className="text-sm text-brand-black/80">No experiences yet.</p> : experiences.map((exp, i) => (
                <div key={exp.id} className={`rounded-xl border p-4 ${editingExpId === exp.id ? "border-accent/40 bg-accent/[0.03]" : "border-black/10"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex gap-3 min-w-0">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-black/5">
                        {exp.mainImage ? <img src={exp.mainImage} alt={exp.title} className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-brand-black">{exp.title}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${exp.published ? "bg-green-50 text-green-700" : "bg-black/5 text-brand-black/80"}`}>{exp.published ? "Published" : "Draft"}</span>
                        </div>
                        <p className="mt-1 text-xs text-brand-black/80">/{exp.slug} �� order {exp.displayOrder}{exp.event?.title ? ` �� ${exp.event.title}` : ""}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-brand-black/75">{exp.description}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => moveExp(i, -1)} disabled={i === 0} className="rounded-md border border-black/10 p-2 hover:bg-black/5 disabled:opacity-30"><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => moveExp(i, 1)} disabled={i === experiences.length - 1} className="rounded-md border border-black/10 p-2 hover:bg-black/5 disabled:opacity-30"><ArrowDown size={14} /></button>
                      <Button size="sm" variant="secondary" onClick={() => startEditExp(exp)}>Edit</Button>
                      <Button size="sm" variant="secondary" onClick={() => togglePublish(exp)}>{exp.published ? <><EyeOff size={14} className="mr-1"/>Unpublish</> : <><Eye size={14} className="mr-1"/>Publish</>}</Button>
                      <Button size="sm" variant="secondary" onClick={() => archiveExp(exp)}><Archive size={14} className="mr-1"/>Archive</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-display text-2xl text-brand-black">{editingExpId ? "Edit experience" : "Create experience"}</h2>
            <div className="mt-4 space-y-4">
              <Input label="Title" value={expForm.title} onChange={(e) => { setExp("title", e.target.value); if (!editingExpId) setExp("slug", slugify(e.target.value)); }} />
              <Input label="Slug" value={expForm.slug} onChange={(e) => setExp("slug", slugify(e.target.value))} />
              <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Short description</span><textarea className="w-full rounded-xl border border-black/10 px-3 py-2" rows={3} value={expForm.description} onChange={(e) => setExp("description", e.target.value)} /></label>
              <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Detailed description</span><textarea className="w-full rounded-xl border border-black/10 px-3 py-2" rows={4} value={expForm.detailedDescription} onChange={(e) => setExp("detailedDescription", e.target.value)} /></label>

              <div>
                <div className="mb-1 flex items-center justify-between"><span className="text-sm text-brand-black/80">Main image</span><label className="cursor-pointer text-xs font-semibold text-accent hover:underline"><input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload("mainImage", e.target.files[0])} />{uploading === "mainImage" ? "Uploading..." : "Upload"}</label></div>
                <Input label="" value={expForm.mainImage} onChange={(e) => setExp("mainImage", e.target.value)} placeholder="Image URL or /media/..." />
                {expForm.mainImage && <img src={expForm.mainImage} alt="Main preview" className="mt-2 h-28 w-full rounded-lg object-cover" />}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between"><span className="text-sm text-brand-black/80">Gallery images</span><label className="cursor-pointer text-xs font-semibold text-accent hover:underline"><input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload("gallery", e.target.files[0])} />{uploading === "gallery" ? "Uploading..." : "Add image"}</label></div>
                <div className="space-y-2">
                  {expForm.galleryImages.map((img, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm" value={img} onChange={(e) => setExp("galleryImages", expForm.galleryImages.map((g, i) => i === idx ? e.target.value : g))} />
                      <button type="button" className="rounded-lg border border-black/10 px-2 text-brand-black/75 hover:text-red-600" onClick={() => setExp("galleryImages", expForm.galleryImages.filter((_, i) => i !== idx))}><Trash2 size={14} /></button>
                    </div>
                  ))}
                  {expForm.galleryImages.length > 0 && <div className="flex flex-wrap gap-2">{expForm.galleryImages.map((img, i) => img ? <img key={i} src={img} alt="" className="h-14 w-14 rounded-md object-cover" /> : null)}</div>}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between"><span className="text-sm text-brand-black/80">Video URL (optional)</span><label className="cursor-pointer text-xs font-semibold text-accent hover:underline"><input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload("video", e.target.files[0])} />{uploading === "video" ? "Uploading..." : "Upload video"}</label></div>
                <Input label="" value={expForm.videoUrl} onChange={(e) => setExp("videoUrl", e.target.value)} placeholder="https://... or /uploads/..." />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input label="Display order" type="number" value={expForm.displayOrder} onChange={(e) => setExp("displayOrder", Number(e.target.value))} />
                <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Published</span><select className="w-full rounded-xl border border-black/10 px-3 py-2" value={expForm.published ? "yes" : "no"} onChange={(e) => setExp("published", e.target.value === "yes")}><option value="no">Draft</option><option value="yes">Published</option></select></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="CTA label" value={expForm.ctaLabel} onChange={(e) => setExp("ctaLabel", e.target.value)} />
                <Input label="CTA href" value={expForm.ctaHref} onChange={(e) => setExp("ctaHref", e.target.value)} />
              </div>

              <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Associated event</span>
                <select className="w-full rounded-xl border border-black/10 px-3 py-2" value={expForm.eventId} onChange={(e) => setExp("eventId", e.target.value)}>
                  <option value="">None</option>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}{ev.enabled ? "" : " (disabled)"}</option>)}
                </select>
              </label>

              <div>
                <span className="mb-1 block text-sm text-brand-black/80">Associated menu products</span>
                <div className="max-h-48 overflow-auto rounded-xl border border-black/10 p-2 space-y-1">
                  {products.filter((p) => !p.isArchived).map((p) => {
                    const checked = expForm.associatedProductIds.includes(p.id);
                    return (
                      <label key={p.id} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-black/[0.03]">
                        <input type="checkbox" checked={checked} onChange={(e) => setExp("associatedProductIds", e.target.checked ? [...expForm.associatedProductIds, p.id] : expForm.associatedProductIds.filter((id) => id !== p.id))} />
                        <span className="truncate">{p.name}</span>
                        <span className="ml-auto text-xs text-brand-black/80">{formatGhs(p.pricePesewas)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button onClick={saveExp} disabled={savingExp}><Save size={14} className="mr-1" />{savingExp ? "Saving..." : editingExpId ? "Update experience" : "Create experience"}</Button>
                {editingExpId && <Button variant="secondary" onClick={startCreateExp}>Cancel</Button>}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
