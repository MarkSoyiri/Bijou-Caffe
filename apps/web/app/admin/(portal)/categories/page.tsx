"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Category = { id: string; name: string; slug: string; description: string | null; image: string | null; displayOrder: number; isActive: boolean };

const empty = { name: "", slug: "", description: "", image: "", displayOrder: 0, isActive: true };

export default function AdminCategoriesPage() {
  const { push } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try { const d = await apiFetch<{ categories: Category[] }>("/admin/categories"); setCategories(d.categories); }
    catch (e: any) { push(e?.message || "Failed to load categories", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  function set(k: string, v: any) { setForm((p: any) => ({ ...p, [k]: v })); }
  function edit(c: Category) { setEditingId(c.id); setForm({ name: c.name, slug: c.slug, description: c.description || "", image: c.image || "", displayOrder: c.displayOrder, isActive: c.isActive }); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, description: form.description || null, image: form.image || null, displayOrder: Number(form.displayOrder) || 0 };
      if (editingId) await apiFetch(`/admin/categories/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await apiFetch("/admin/categories", { method: "POST", body: JSON.stringify(payload) });
      push(editingId ? "Category updated" : "Category created", "success");
      setEditingId(null); setForm(empty); await load();
    } catch (e: any) { push(e?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  }

  async function archive(id: string) {
    if (!confirm("Archive this category?")) return;
    try { await apiFetch(`/admin/categories/${id}`, { method: "DELETE" }); push("Category archived", "success"); await load(); }
    catch (e: any) { push(e?.message || "Archive failed", "error"); }
  }

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Categories</h1>
      <div className="mt-8 grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={save} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">{editingId ? "Edit category" : "Create category"}</h2>
          <Input label="Name" value={form.name} onChange={e=>set("name",e.target.value)} required />
          <Input label="Slug" value={form.slug} onChange={e=>set("slug",e.target.value)} required />
          <Input label="Description" value={form.description} onChange={e=>set("description",e.target.value)} />
          <Input label="Image URL" value={form.image} onChange={e=>set("image",e.target.value)} />
          <Input label="Display order" type="number" value={form.displayOrder} onChange={e=>set("displayOrder",e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.isActive} onChange={e=>set("isActive",e.target.checked)} /> Active</label>
          <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving?"Saving...":editingId?"Update":"Create"}</Button>{editingId && <Button type="button" variant="secondary" onClick={()=>{setEditingId(null); setForm(empty);}}>Cancel</Button>}</div>
        </form>
        <div className="rounded-2xl border border-black/10 bg-white p-5 overflow-x-auto">
          {loading ? <p className="text-sm text-brand-black/75">Loading...</p> : (
            <table className="w-full text-sm"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="py-3 pr-4">Name</th><th className="py-3 pr-4">Slug</th><th className="py-3 pr-4">Order</th><th className="py-3 pr-4">Active</th><th className="py-3 pr-4">Actions</th></tr></thead>
              <tbody>{categories.map(c => <tr key={c.id} className="border-b border-black/5"><td className="py-3 pr-4 font-medium">{c.name}</td><td className="py-3 pr-4">{c.slug}</td><td className="py-3 pr-4">{c.displayOrder}</td><td className="py-3 pr-4">{c.isActive?"Yes":"No"}</td><td className="py-3 pr-4"><div className="flex gap-2"><button onClick={()=>edit(c)} className="text-accent">Edit</button><button onClick={()=>archive(c.id)} className="text-red-600">Archive</button></div></td></tr>)}</tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}