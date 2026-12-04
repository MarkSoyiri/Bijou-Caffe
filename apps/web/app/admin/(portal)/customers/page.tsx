"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

export default function AdminCustomersPage() {
  const { push } = useToast();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const data = await apiFetch<{ customers: any[] }>(`/admin/customers${q}`);
      setCustomers(data.customers);
    } catch (e: any) { push(e?.message || "Failed to load customers", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Customers</h1>
      <div className="mt-6 flex gap-3"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone" className="rounded-xl border border-black/10 px-4 py-2.5 text-sm w-full max-w-md" /><button onClick={load} className="rounded-xl bg-brand-black px-4 py-2.5 text-sm font-semibold text-white">Search</button></div>
      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : customers.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No customers found.</p> : (
          <table className="w-full text-sm min-w-[700px]"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Name</th><th className="p-4">Contact</th><th className="p-4">Status</th><th className="p-4">Orders</th><th className="p-4">Joined</th></tr></thead>
            <tbody>{customers.map(c => (<tr key={c.id} className="border-b border-black/5"><td className="p-4 font-medium">{c.fullName}</td><td className="p-4"><div>{c.email}</div><div className="text-xs text-brand-black/80">{c.phone || "—"}</div></td><td className="p-4">{c.accountStatus}</td><td className="p-4">{c.totalOrders}</td><td className="p-4 text-brand-black/75">{new Date(c.createdAt).toLocaleDateString()}</td></tr>))}</tbody></table>
        )}
      </div>
    </div>
  );
}