"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import { formatGhs } from "@/lib/format";

type Category = { id: string; name: string; slug?: string; isActive?: boolean };
type CustomizationOption = { id: string; label: string; priceDeltaPesewas: number; isAvailable: boolean };
type CustomizationGroup = { id: string; name: string; type: "single" | "multiple"; required: boolean; minSelections: number; maxSelections: number | null; options: CustomizationOption[] };
type AdminProduct = {
  id: string; name: string; slug: string; description?: string | null; categoryId: string;
  pricePesewas: number; availability: "AVAILABLE" | "UNAVAILABLE"; featured: boolean; popular: boolean;
  signature: boolean; signatureOrder: number; category?: { name: string } | null; images: string[];
  isArchived?: boolean; preparationNotes?: string | null; preparationMinutes?: number | null; customizationGroups?: CustomizationGroup[];
  createdAt?: string; updatedAt?: string;
};

type FormState = {
  name: string; slug: string; description: string; categoryId: string; pricePesewas: string; imageUrl: string;
  availability: "AVAILABLE" | "UNAVAILABLE"; featured: boolean; popular: boolean; signature: boolean; signatureOrder: string;
  preparationNotes: string; preparationMinutes: string; customizationGroupsJson: string;
};

const emptyForm = (categoryId = ""): FormState => ({
  name: "", slug: "", description: "", categoryId, pricePesewas: "", imageUrl: "",
  availability: "AVAILABLE", featured: false, popular: false, signature: false, signatureOrder: "0",
  preparationNotes: "", preparationMinutes: "", customizationGroupsJson: "[]",
});

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

function productToForm(p: AdminProduct): FormState {
  return {
    name: p.name || "",
    slug: p.slug || "",
    description: p.description || "",
    categoryId: p.categoryId || "",
    pricePesewas: String(p.pricePesewas ?? 0),
    imageUrl: p.images?.[0] || "",
    availability: p.availability || "AVAILABLE",
    featured: !!p.featured,
    popular: !!p.popular,
    signature: !!p.signature,
    signatureOrder: String(p.signatureOrder ?? 0),
    preparationNotes: p.preparationNotes || "",
    preparationMinutes: p.preparationMinutes == null ? "" : String(p.preparationMinutes),
    customizationGroupsJson: JSON.stringify(p.customizationGroups || [], null, 2),
  };
}

function parseGroups(json: string): CustomizationGroup[] {
  const parsed = JSON.parse(json || "[]");
  if (!Array.isArray(parsed)) throw new Error("Customization groups must be a JSON array");
  return parsed;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm());
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function notify(type: "success" | "error", text: string) {
    setNotice({ type, text });
    window.setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 3500);
  }

  async function load() {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        apiFetch<{ products: AdminProduct[] }>("/admin/products"),
        apiFetch<{ categories: Category[] }>("/admin/categories"),
      ]);
      setProducts(p.products || []);
      setCategories(c.categories || []);
      setForm((f) => ({ ...f, categoryId: f.categoryId || c.categories?.[0]?.id || "" }));
      setEditForm((f) => ({ ...f, categoryId: f.categoryId || c.categories?.[0]?.id || "" }));
    } catch (e: any) {
      notify("error", e?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  function setCreate<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((p) => ({ ...p, [k]: v })); }
  function setEdit<K extends keyof FormState>(k: K, v: FormState[K]) { setEditForm((p) => ({ ...p, [k]: v })); }

  async function uploadImage(file: File, target: "create" | "edit") {
    setUploading(target);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_BASE_URL}/admin/media/upload`, {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error?.message || "Image upload failed");
      }
      const url = json.data?.media?.url || json.data?.url;
      if (!url) throw new Error("Upload did not return an image URL");
      if (target === "create") setCreate("imageUrl", url);
      else setEdit("imageUrl", url);
      notify("success", "Image uploaded");
    } catch (e: any) {
      notify("error", e?.message || "Image upload failed");
    } finally {
      setUploading(null);
    }
  }

  function buildPayload(f: FormState) {
    const name = f.name.trim();
    const slug = f.slug.trim();
    const categoryId = f.categoryId;
    const pricePesewas = Number(f.pricePesewas);
    if (!name) throw new Error("Name is required");
    if (!slug) throw new Error("Slug is required");
    if (!categoryId) throw new Error("Category is required");
    if (!Number.isFinite(pricePesewas) || pricePesewas < 0) throw new Error("Price must be a valid number (pesewas)");
    let customizationGroups: any[] = [];
    try { customizationGroups = parseGroups(f.customizationGroupsJson); } catch { throw new Error("Customization groups JSON is invalid"); }
    return {
      name,
      slug,
      description: f.description.trim() || null,
      categoryId,
      images: f.imageUrl.trim() ? [f.imageUrl.trim()] : [],
      pricePesewas: Math.round(pricePesewas),
      availability: f.availability,
      featured: !!f.featured,
      popular: !!f.popular,
      signature: !!f.signature,
      signatureOrder: Number(f.signatureOrder) || 0,
      preparationNotes: f.preparationNotes.trim() || null,
      preparationMinutes: f.preparationMinutes.trim() ? Math.max(1, Math.round(Number(f.preparationMinutes))) : null,
      customizationGroups,
    };
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = buildPayload(form);
      await apiFetch("/admin/products", { method: "POST", body: JSON.stringify(payload) });
      notify("success", "Product created");
      setForm(emptyForm(form.categoryId));
      await load();
    } catch (e: any) {
      notify("error", e?.message || "Create failed");
    } finally {
      setCreating(false);
    }
  }

  function openEdit(p: AdminProduct) {
    setEditing(p);
    setEditForm(productToForm(p));
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = buildPayload(editForm);
      await apiFetch(`/admin/products/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      notify("success", "Product updated");
      setEditing(null);
      await load();
    } catch (e: any) {
      notify("error", e?.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  }

  async function archive(id: string, name: string) {
    if (!confirm(`Archive "${name}"? It will be removed from the customer menu but kept in the database.`)) return;
    try {
      await apiFetch(`/admin/products/${id}`, { method: "DELETE" });
      notify("success", "Product archived");
      if (editing?.id === id) setEditing(null);
      await load();
    } catch (e: any) {
      notify("error", e?.message || "Archive failed");
    }
  }

  async function removeProduct(id: string, name: string) {
    if (!confirm(`Permanently delete "${name}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/admin/products/${id}?permanent=true`, { method: "DELETE" });
      notify("success", "Product deleted");
      if (editing?.id === id) setEditing(null);
      await load();
    } catch (e: any) {
      notify("error", e?.message || "Delete failed");
    }
  }

  async function quickToggle(p: AdminProduct, patch: Partial<Pick<AdminProduct, "availability" | "featured">>) {
    try {
      await apiFetch(`/admin/products/${p.id}`, { method: "PATCH", body: JSON.stringify(patch) });
      notify("success", "Product updated");
      await load();
    } catch (e: any) {
      notify("error", e?.message || "Update failed");
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.slug, p.category?.name, p.availability].some((v) => String(v || "").toLowerCase().includes(q)));
  }, [products, query]);

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Products</h1>
      <p className="mt-2 text-sm text-brand-black/60">Create, edit, upload images, and manage menu availability. Changes save to the database and appear on the customer menu.</p>

      {notice && (
        <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${notice.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[440px_1fr]">
        <form onSubmit={create} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold text-brand-black">Add food item</h2>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={e => { setCreate("name", e.target.value); if (!form.slug || form.slug === slugify(form.name)) setCreate("slug", slugify(e.target.value)); }} required /></Field>
          <Field label="Slug"><input className={inputCls} value={form.slug} onChange={e => setCreate("slug", slugify(e.target.value))} required /></Field>
          <Field label="Description"><textarea className={inputCls + " min-h-[90px]"} value={form.description} onChange={e => setCreate("description", e.target.value)} /></Field>
          <Field label="Category">
            <select className={inputCls} value={form.categoryId} onChange={e => setCreate("categoryId", e.target.value)} required>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (pesewas)"><input className={inputCls} type="number" min={0} value={form.pricePesewas} onChange={e => setCreate("pricePesewas", e.target.value)} required /></Field>
            <Field label="Preview"><div className="rounded-xl border border-black/10 bg-black/[0.02] px-3 py-2 text-sm text-brand-black/70">{form.pricePesewas ? formatGhs(Number(form.pricePesewas) || 0) : "GHS 0.00"}</div></Field>
          </div>
          <ImageField
            label="Food image"
            value={form.imageUrl}
            onChange={(v) => setCreate("imageUrl", v)}
            uploading={uploading === "create"}
            onUpload={(file) => void uploadImage(file, "create")}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Availability">
              <select className={inputCls} value={form.availability} onChange={e => setCreate("availability", e.target.value as any)}>
                <option value="AVAILABLE">Available</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </Field>
            <Field label="Signature order"><input className={inputCls} type="number" value={form.signatureOrder} onChange={e => setCreate("signatureOrder", e.target.value)} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Preparation notes (optional)"><input className={inputCls} value={form.preparationNotes} onChange={e => setCreate("preparationNotes", e.target.value)} /></Field>
            <Field label="Prep time (minutes, optional)"><input className={inputCls} type="number" min={1} max={240} placeholder="Use default" value={form.preparationMinutes} onChange={e => setCreate("preparationMinutes", e.target.value)} /></Field>
          </div>
          <Checks form={form} set={setCreate} />
          <button type="submit" disabled={creating} className={primaryBtn}>{creating ? "Creating..." : "Create product"}</button>
        </form>

        <div className="rounded-2xl border border-black/10 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-brand-black">Menu items</h2>
              <p className="text-sm text-brand-black/55">{products.length} item(s)</p>
            </div>
            <input className={inputCls + " sm:max-w-xs"} placeholder="Search products..." value={query} onChange={e => setQuery(e.target.value)} />
          </div>

          {loading ? <p className="mt-4 text-sm text-brand-black/75">Loading...</p> : filtered.length === 0 ? <p className="mt-4 text-sm text-brand-black/75">No products found.</p> : (
            <div className="mt-4 space-y-3">
              {filtered.map((product) => (
                <div key={product.id} className="rounded-xl border border-black/10 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/[0.04] border border-black/5">
                        {product.images?.[0] ? <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-[10px] text-brand-black/35">No image</div>}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-brand-black">{product.name}</p>
                          {product.isArchived && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">Archived</span>}
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${product.availability === "AVAILABLE" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>
                            {product.availability === "AVAILABLE" ? "Available" : "Unavailable"}
                          </span>
                          {product.featured && <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[11px] text-brand-black/70">Featured</span>}
                          {product.popular && <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[11px] text-brand-black/70">Popular</span>}
                          {product.signature && <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[11px] text-brand-black/70">Signature</span>}
                        </div>
                        <p className="mt-1 text-sm text-brand-black/60">{product.category?.name || "Uncategorized"} · {formatGhs(product.pricePesewas)}</p>
                        {product.description ? <p className="mt-1 line-clamp-2 text-xs text-brand-black/50">{product.description}</p> : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button type="button" className={secondaryBtn} onClick={() => openEdit(product)}>Edit</button>
                      <button type="button" className={secondaryBtn} onClick={() => void quickToggle(product, { availability: product.availability === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE" })}>
                        {product.availability === "AVAILABLE" ? "Mark unavailable" : "Mark available"}
                      </button>
                      <button type="button" className={secondaryBtn} onClick={() => void archive(product.id, product.name)}>Archive</button>
                      <button type="button" className={dangerBtn} onClick={() => void removeProduct(product.id, product.name)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-brand-black">Edit food item</h2>
                <p className="mt-1 text-sm text-brand-black/55">Update details, image, price, category, and availability.</p>
              </div>
              <button type="button" className={secondaryBtn} onClick={() => setEditing(null)}>Close</button>
            </div>

            <form onSubmit={saveEdit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name"><input className={inputCls} value={editForm.name} onChange={e => setEdit("name", e.target.value)} required /></Field>
                <Field label="Slug"><input className={inputCls} value={editForm.slug} onChange={e => setEdit("slug", slugify(e.target.value))} required /></Field>
              </div>
              <Field label="Description"><textarea className={inputCls + " min-h-[100px]"} value={editForm.description} onChange={e => setEdit("description", e.target.value)} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category">
                  <select className={inputCls} value={editForm.categoryId} onChange={e => setEdit("categoryId", e.target.value)} required>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="Availability">
                  <select className={inputCls} value={editForm.availability} onChange={e => setEdit("availability", e.target.value as any)}>
                    <option value="AVAILABLE">Available</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                  </select>
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price (pesewas)"><input className={inputCls} type="number" min={0} value={editForm.pricePesewas} onChange={e => setEdit("pricePesewas", e.target.value)} required /></Field>
                <Field label="Price preview"><div className="rounded-xl border border-black/10 bg-black/[0.02] px-3 py-2 text-sm text-brand-black/70">{editForm.pricePesewas ? formatGhs(Number(editForm.pricePesewas) || 0) : "GHS 0.00"}</div></Field>
              </div>
              <ImageField
                label="Food image"
                value={editForm.imageUrl}
                onChange={(v) => setEdit("imageUrl", v)}
                uploading={uploading === "edit"}
                onUpload={(file) => void uploadImage(file, "edit")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Signature order"><input className={inputCls} type="number" value={editForm.signatureOrder} onChange={e => setEdit("signatureOrder", e.target.value)} /></Field>
                <Field label="Preparation notes (optional)"><input className={inputCls} value={editForm.preparationNotes} onChange={e => setEdit("preparationNotes", e.target.value)} /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Prep time (minutes, optional)"><input className={inputCls} type="number" min={1} max={240} placeholder="Use default" value={editForm.preparationMinutes} onChange={e => setEdit("preparationMinutes", e.target.value)} /></Field>
              </div>
              <Checks form={editForm} set={setEdit} />
              <Field label="Customization groups (advanced JSON)">
                <textarea className={inputCls + " min-h-[180px] font-mono text-xs"} value={editForm.customizationGroupsJson} onChange={e => setEdit("customizationGroupsJson", e.target.value)} />
                <p className="mt-1 text-[11px] text-brand-black/45">Preserves existing options/add-ons. Edit only if you know the structure.</p>
              </Field>

              <div className="flex flex-wrap justify-end gap-2 border-t border-black/10 pt-4">
                <button type="button" className={secondaryBtn} onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" disabled={saving} className={primaryBtn}>{saving ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus:border-accent/40 bg-white";
const primaryBtn = "inline-flex items-center justify-center rounded-xl bg-brand-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent disabled:opacity-60";
const secondaryBtn = "inline-flex items-center justify-center rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-brand-black/75 hover:bg-black/[0.02]";
const dangerBtn = "inline-flex items-center justify-center rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-sm text-brand-black/80">{label}</span>{children}</label>;
}

function Checks({ form, set }: { form: FormState; set: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  return (
    <div className="flex flex-wrap gap-4 text-sm text-brand-black/80">
      <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.featured} onChange={e => set("featured", e.target.checked)} />Featured</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.popular} onChange={e => set("popular", e.target.checked)} />Popular</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.signature} onChange={e => set("signature", e.target.checked)} />Signature</label>
    </div>
  );
}

function ImageField({ label, value, onChange, uploading, onUpload }: { label: string; value: string; onChange: (v: string) => void; uploading: boolean; onUpload: (file: File) => void }) {
  return (
    <div className="block">
      <span className="mb-1 block text-sm text-brand-black/80">{label}</span>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/[0.03]">
          {value ? <img src={value} alt="Food preview" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] text-brand-black/35">No image</div>}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Image URL (or upload)" />
          <div className="flex flex-wrap items-center gap-2">
            <label className={secondaryBtn + " cursor-pointer"}>
              {uploading ? "Uploading..." : "Upload image"}
              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); e.currentTarget.value = ""; }} />
            </label>
            {value ? <button type="button" className={secondaryBtn} onClick={() => onChange("")}>Remove image</button> : null}
          </div>
          <p className="text-[11px] text-brand-black/45">Upload uses the existing admin media upload. If you don’t choose a new image, the existing image stays.</p>
        </div>
      </div>
    </div>
  );
}
