"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

type ContactMessage = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "NEW" | "READ" | "ARCHIVED";
  createdAt: string;
};

const STATUSES = ["NEW", "READ", "ARCHIVED"] as const;

export default function AdminContactMessagesPage() {
  const { push } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  async function load(p = page) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: "20" });
      if (status) qs.set("status", status);
      if (search.trim()) qs.set("search", search.trim());
      const d = await apiFetch<{ messages: ContactMessage[]; total: number; page: number }>(`/admin/contact-messages?${qs.toString()}`);
      setMessages(d.messages || []);
      setTotal(d.total || 0);
      setPage(d.page || p);
    } catch (e: any) {
      push(e?.message || "Failed to load contact messages", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(1); }, [status]); // eslint-disable-line

  async function updateStatus(id: string, next: ContactMessage["status"]) {
    try {
      await apiFetch(`/admin/contact-messages/${id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
      push("Status updated", "success");
      await load(page);
      if (selected?.id === id) setSelected((s) => s ? { ...s, status: next } : s);
    } catch (e: any) {
      push(e?.message || "Failed to update status", "error");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-6 sm:p-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
        <h1 className="mt-2 font-display text-4xl text-brand-black">Contact Messages</h1>
        <p className="mt-2 text-sm text-brand-black/75">Review and manage messages submitted from the contact page.</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, subject..." className="w-full sm:max-w-sm rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button variant="outline" onClick={() => void load(1)}>Search</Button>
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white overflow-x-auto">
        {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : messages.length === 0 ? <p className="p-5 text-sm text-brand-black/75">No contact messages found.</p> : (
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left text-brand-black/80">
                <th className="p-4">From</th><th className="p-4">Subject</th><th className="p-4">Status</th><th className="p-4">Received</th><th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr key={m.id} className="border-b border-black/5 align-top">
                  <td className="p-4"><div className="font-medium">{m.fullName}</div><div className="text-xs text-brand-black/80">{m.email}</div>{m.phone && <div className="text-xs text-brand-black/80">{m.phone}</div>}</td>
                  <td className="p-4"><button className="text-left hover:text-accent" onClick={() => setSelected(m)}><div className="font-medium">{m.subject}</div><div className="mt-1 text-xs text-brand-black/80 max-w-md overflow-hidden [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical]">{m.message}</div></button></td>
                  <td className="p-4"><span className="inline-flex rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-semibold">{m.status}</span></td>
                  <td className="p-4 text-xs text-brand-black/80">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="p-4"><div className="flex flex-wrap gap-2">{m.status !== "READ" && <button className="text-xs text-accent" onClick={() => void updateStatus(m.id, "READ")}>Mark read</button>}{m.status !== "ARCHIVED" && <button className="text-xs text-brand-black/75" onClick={() => void updateStatus(m.id, "ARCHIVED")}>Archive</button>}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => void load(page - 1)}>Prev</Button>
        <span>Page {page} / {totalPages}</span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => void load(page + 1)}>Next</Button>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-[#FBFBFA] border-l border-black/10 shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4">
              <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Contact message</p><h2 className="font-display text-2xl">{selected.subject}</h2></div>
              <button className="rounded-lg border border-black/10 px-3 py-2 text-sm" onClick={() => setSelected(null)}>Close</button>
            </div>
            <div className="space-y-5 p-5 text-sm">
              <div className="rounded-2xl border border-black/10 bg-white p-5 space-y-2">
                <div><span className="text-brand-black/80">From:</span> <span className="font-medium">{selected.fullName}</span></div>
                <div><span className="text-brand-black/80">Email:</span> <a href={`mailto:${selected.email}`} className="text-accent">{selected.email}</a></div>
                {selected.phone && <div><span className="text-brand-black/80">Phone:</span> <a href={`tel:${selected.phone}`} className="text-accent">{selected.phone}</a></div>}
                <div><span className="text-brand-black/80">Received:</span> {new Date(selected.createdAt).toLocaleString()}</div>
                <div><span className="text-brand-black/80">Status:</span> {selected.status}</div>
              </div>
              <div className="rounded-2xl border border-black/10 bg-white p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">Message</p>
                <p className="mt-3 whitespace-pre-wrap leading-7 text-brand-black/85">{selected.message}</p>
              </div>
              <div className="flex gap-2">
                {selected.status !== "READ" && <Button size="sm" onClick={() => void updateStatus(selected.id, "READ")}>Mark read</Button>}
                {selected.status !== "ARCHIVED" && <Button size="sm" variant="outline" onClick={() => void updateStatus(selected.id, "ARCHIVED")}>Archive</Button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
