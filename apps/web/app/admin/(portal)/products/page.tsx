"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatGhs } from "@/lib/format";

type Category = { id: string; name: string };
type AdminProduct = { id: string; name: string; slug: string; description?: string | null; categoryId: string; pricePesewas: number; availability: "AVAILABLE" | "UNAVAILABLE"; featured: boolean; popular: boolean; signature: boolean; signatureOrder: number; category?: { name: string } | null; images: string[]; isArchived?: boolean };

const empty = { name: "", slug: "", description: "", categoryId: "", pricePesewas: 0, availability: "AVAILABLE", featured: false, popular: false, signature: false, signatureOrder: 0, imageUrl: "" };

export default function AdminProductsPage() {
  const { push } = useToast();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(empty);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([apiFetch<{ products: AdminProduct[] }>("/admin/products"), apiFetch<{ categories: Category[] }>("/admin/categories")]);
      setProducts(p.products); setCategories(c.categories);
      if (!form.categoryId && c.categories[0]) setForm((f:any)=>({...f, categoryId: c.categories[0].id}));
    } catch (e: any) { push(e?.message || "Failed to load products", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  function updateLocal(id: string, patch: Partial<AdminProduct>) { setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))); }
  function set(k:string,v:any){ setForm((p:any)=>({...p,[k]:v})); }

  async function create(e: React.FormEvent) {
    e.preventDefault(); setCreating(true);
    try {
      await apiFetch("/admin/products", { method:"POST", body: JSON.stringify({ name: form.name, slug: form.slug, description: form.description || null, categoryId: form.categoryId, images: form.imageUrl ? [form.imageUrl] : [], pricePesewas: Number(form.pricePesewas)||0, availability: form.availability, featured: !!form.featured, popular: !!form.popular, signature: !!form.signature, signatureOrder: Number(form.signatureOrder)||0, customizationGroups: [], preparationNotes: null }) });
      push("Product created", "success"); setForm({ ...empty, categoryId: form.categoryId }); await load();
    } catch(e:any){ push(e?.message||"Create failed","error"); } finally { setCreating(false); }
  }

  async function save(product: AdminProduct) {
    setSavingId(product.id);
    try {
      await apiFetch(`/admin/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ availability: product.availability, featured: product.featured, popular: product.popular, signature: product.signature, signatureOrder: Number(product.signatureOrder) || 0 }) });
      push("Product updated", "success"); await load();
    } catch (e: any) { push(e?.message || "Failed to update product", "error"); }
    finally { setSavingId(null); }
  }

  async function archive(id: string) {
    if (!confirm("Archive this product?")) return;
    try { await apiFetch(`/admin/products/${id}`, { method:"DELETE" }); push("Product archived","success"); await load(); }
    catch(e:any){ push(e?.message||"Archive failed","error"); }
  }

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Products</h1>
      <div className="mt-8 grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={create} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Create product</h2>
          <Input label="Name" value={form.name} onChange={e=>set("name",e.target.value)} required />
          <Input label="Slug" value={form.slug} onChange={e=>set("slug",e.target.value)} required />
          <Input label="Description" value={form.description} onChange={e=>set("description",e.target.value)} />
          <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Category</span><select className="w-full rounded-xl border border-black/10 px-3 py-2" value={form.categoryId} onChange={e=>set("categoryId",e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <Input label="Price (pesewas)" type="number" value={form.pricePesewas} onChange={e=>set("pricePesewas",e.target.value)} required />
          <Input label="Image URL" value={form.imageUrl} onChange={e=>set("imageUrl",e.target.value)} />
          <label className="block text-sm"><span className="mb-1 block text-brand-black/80">Availability</span><select className="w-full rounded-xl border border-black/10 px-3 py-2" value={form.availability} onChange={e=>set("availability",e.target.value)}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select></label>
          <div className="flex flex-wrap gap-4 text-sm"><label className="flex gap-2"><input type="checkbox" checked={!!form.featured} onChange={e=>set("featured",e.target.checked)}/>Featured</label><label className="flex gap-2"><input type="checkbox" checked={!!form.popular} onChange={e=>set("popular",e.target.checked)}/>Popular</label><label className="flex gap-2"><input type="checkbox" checked={!!form.signature} onChange={e=>set("signature",e.target.checked)}/>Signature</label></div>
          <Button type="submit" disabled={creating}>{creating?"Creating...":"Create product"}</Button>
        </form>

        <div className="rounded-2xl border border-black/10 bg-white p-5">
          {loading ? <p className="text-sm text-brand-black/75">Loading...</p> : products.length === 0 ? <p className="text-sm text-brand-black/75">No products found.</p> : (
            <div className="space-y-3">
              {products.map((product) => (
                <div key={product.id} className="grid gap-3 rounded-xl border border-black/10 p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-brand-black">{product.name}</p>
                      <span className="text-xs text-brand-black/80">{product.category?.name || "Uncategorized"}</span>
                      <span className="text-xs text-brand-black/80">{formatGhs(product.pricePesewas)}</span>
                      {product.isArchived && <span className="text-xs text-red-600">Archived</span>}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-sm">
                      <label className="flex items-center gap-2"><input type="checkbox" checked={product.signature} onChange={(e) => updateLocal(product.id, { signature: e.target.checked })} /> Signature</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={product.featured} onChange={(e) => updateLocal(product.id, { featured: e.target.checked })} /> Featured</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={product.popular} onChange={(e) => updateLocal(product.id, { popular: e.target.checked })} /> Popular</label>
                      <label className="flex items-center gap-2"><span className="text-brand-black/80">Availability</span><select className="rounded-lg border border-black/10 px-2 py-1 text-sm" value={product.availability} onChange={(e) => updateLocal(product.id, { availability: e.target.value as any })}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select></label>
                      <label className="flex items-center gap-2"><span className="text-brand-black/80">Signature order</span><input type="number" className="w-20 rounded-lg border border-black/10 px-2 py-1 text-sm" value={product.signatureOrder} onChange={(e) => updateLocal(product.id, { signatureOrder: Number(e.target.value) })} /></label>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => save(product)} disabled={savingId === product.id}>{savingId === product.id ? "Saving..." : "Save"}</Button>
                    <Button size="sm" variant="secondary" onClick={() => archive(product.id)}>Archive</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}