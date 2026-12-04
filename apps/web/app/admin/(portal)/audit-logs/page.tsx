"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

export default function AdminAuditLogsPage() {
  const { push } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(20);
  const [filters, setFilters] = useState({ action: "", resourceType: "", actor: "", resourceId: "", from: "", to: "" });

  async function load(p = page, f = filters) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
      const d = await apiFetch<{ logs: any[]; total: number; page: number; limit: number }>(`/admin/audit-logs?${params.toString()}`);
      setLogs(d.logs);
      setTotal(d.total);
      setPage(d.page);
    } catch (e: any) {
      push(e?.message || "Failed to load audit logs", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(1, filters); }, []); // eslint-disable-line

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
      <h1 className="mt-2 font-display text-4xl text-brand-black">Audit Logs</h1>
      <p className="mt-2 text-sm text-brand-black/75">Sensitive administrative actions recorded by the system.</p>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input placeholder="Action" value={filters.action} onChange={e=>setFilters(f=>({...f,action:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <input placeholder="Resource type" value={filters.resourceType} onChange={e=>setFilters(f=>({...f,resourceType:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <input placeholder="Actor" value={filters.actor} onChange={e=>setFilters(f=>({...f,actor:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <input placeholder="Resource ID" value={filters.resourceId} onChange={e=>setFilters(f=>({...f,resourceId:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <input type="date" value={filters.from} onChange={e=>setFilters(f=>({...f,from:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <input type="date" value={filters.to} onChange={e=>setFilters(f=>({...f,to:e.target.value}))} className="rounded-lg border border-black/10 px-3 py-2 text-sm" />
        <div className="sm:col-span-2 lg:col-span-6 flex gap-2">
          <button onClick={()=>load(1, filters)} className="rounded-lg bg-brand-black px-4 py-2 text-sm font-semibold text-white">Apply</button>
          <button onClick={()=>{ const f={action:"",resourceType:"",actor:"",resourceId:"",from:"",to:""}; setFilters(f); load(1,f); }} className="rounded-lg border border-black/10 px-4 py-2 text-sm font-semibold">Clear</button>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : logs.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No audit logs found.</p> : (
          <table className="w-full text-sm min-w-[980px]">
            <thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Time</th><th className="p-4">Actor</th><th className="p-4">Action</th><th className="p-4">Resource</th><th className="p-4">Reason</th></tr></thead>
            <tbody>{logs.map(l => (
              <tr key={l.id} className="border-b border-black/5 align-top">
                <td className="p-4 text-brand-black/75 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="p-4">{l.actorEmail || l.actorId || "—"}<div className="text-xs text-brand-black/80">{l.actorRole || ""}</div></td>
                <td className="p-4 font-medium">{l.action}</td>
                <td className="p-4">{l.resourceType}{l.resourceId ? <div className="text-xs text-brand-black/80 break-all">{l.resourceId}</div> : null}</td>
                <td className="p-4 text-brand-black/75 max-w-[280px]">{l.reason || "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-brand-black/75">
        <span>{total} log{total === 1 ? "" : "s"}</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1 || loading} onClick={()=>load(page-1)} className="rounded-lg border border-black/10 px-3 py-1.5 disabled:opacity-40">Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages || loading} onClick={()=>load(page+1)} className="rounded-lg border border-black/10 px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}
