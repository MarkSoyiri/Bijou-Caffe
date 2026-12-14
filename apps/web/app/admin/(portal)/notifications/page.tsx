"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { getBrowserNotificationPermission, getNotifySoundEnabled, installNotifyAudioUnlock, requestBrowserNotificationPermission, setNotifySoundEnabled } from "@/lib/notify-sound";
import { PushSettingsCard } from "@/components/notifications/push-settings-card";

type Row = {
  id: string;
  type: string;
  title: string;
  message: string;
  orderReference: string | null;
  channel: string;
  status: string;
  providerRef: string | null;
  failureReason: string | null;
  createdAt: string;
};

type Resp = { notifications: Row[]; pagination: { page: number; limit: number; total: number; pages: number } };

function fmt(v: string) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" });
}

function badge(status: string) {
  if (status === "SENT") return "bg-green-50 text-green-700 border-green-200";
  if (status === "FAILED") return "bg-red-50 text-red-700 border-red-200";
  if (status === "SKIPPED") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-gray-50 text-gray-700 border-gray-200";
}

type MyNotification = { id: string; title: string; message: string; orderReference: string | null; actionUrl?: string | null; readAt: string | null; createdAt: string; };

export default function AdminNotificationsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [channel, setChannel] = useState("");
  const [q, setQ] = useState("");
  const [soundOn, setSoundOn] = useState<boolean>(() => getNotifySoundEnabled("admin"));
  const [browserPerm, setBrowserPerm] = useState<string>(() => getBrowserNotificationPermission());
  const [canSeeAudit, setCanSeeAudit] = useState(false);
  useEffect(() => { setNotifySoundEnabled("admin", soundOn); }, [soundOn]);
  useEffect(() => installNotifyAudioUnlock(), []);
  useEffect(() => { apiFetch<{ user: { role: string } }>("/admin/me").then((d) => setCanSeeAudit(["ADMIN","MANAGER"].includes(d.user.role))).catch(() => {}); }, []);

  const myQ = useQuery({
    queryKey: ["notifications", "personal-admin-page"],
    queryFn: () => apiFetch<{ notifications: MyNotification[]; unreadCount: number }>(`/notifications?page=1&limit=30`),
    refetchInterval: 20000,
  });
  const markMine = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications"] }); void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); },
  });
  const markAllMine = useMutation({
    mutationFn: () => apiFetch(`/notifications/read-all`, { method: "POST" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications"] }); void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-notifications", page, status, channel, q],
    queryFn: () => apiFetch<Resp>(`/admin/notifications?page=${page}&limit=25&status=${encodeURIComponent(status)}&channel=${encodeURIComponent(channel)}&q=${encodeURIComponent(q)}`),
    retry: false,
    enabled: canSeeAudit,
  });

  const retry = useMutation({
    mutationFn: (id: string) => apiFetch(`/admin/notifications/${id}/retry`, { method: "POST" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["admin-notifications"] }); },
  });

  const items = data?.notifications ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand-black">Notifications</h1>
          <p className="mt-1 text-sm text-brand-black/60">Delivery status for customer order and account notifications.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[12px] font-semibold transition ${soundOn ? "border-[#7ACD5D]/30 bg-[#F2FAEE] text-[#3F6A33]" : "border-black/10 bg-white text-brand-black/65 hover:bg-black/[0.02]"}`}
            aria-pressed={soundOn}
            title={soundOn ? "In-app sound on" : "In-app sound off"}
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            {soundOn ? "Sound on" : "Sound off"}
          </button>
          <button
            type="button"
            onClick={async () => { const p = await requestBrowserNotificationPermission(); setBrowserPerm(p); }}
            className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-2 text-[12px] font-semibold text-brand-black/70 hover:bg-black/[0.02]"
            title="Browser desktop notifications are controlled by your browser/OS settings"
          >
            {browserPerm === "granted" ? <BellRing size={14} /> : <Bell size={14} />}
            {browserPerm === "granted" ? "Desktop alerts on" : browserPerm === "denied" ? "Desktop alerts blocked" : "Enable desktop alerts"}
          </button>
        </div>
      </div>
      <p className="text-[11px] text-brand-black/45">In-app sound plays after you interact with this page. Desktop alert sound/visibility depends on browser and OS notification settings.</p>
      <PushSettingsCard compact />

      <div className="rounded-2xl border border-black/10 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-black">My notifications</h2>
            <p className="text-sm text-brand-black/55">Personal alerts for your account. {myQ.data?.unreadCount ?? 0} unread.</p>
          </div>
          <button type="button" onClick={() => markAllMine.mutate()} disabled={markAllMine.isPending || (myQ.data?.unreadCount ?? 0) === 0} className="rounded-full border border-black/10 bg-white px-3 py-2 text-[12px] font-semibold text-brand-black/70 hover:bg-black/[0.02] disabled:opacity-50">Mark all read</button>
        </div>
        <div className="mt-3 space-y-2">
          {(myQ.data?.notifications ?? []).length === 0 ? (
            <p className="py-4 text-sm text-brand-black/55">No notifications yet.</p>
          ) : (myQ.data?.notifications ?? []).map((n) => (
            <button key={n.id} onClick={() => { if (!n.readAt) markMine.mutate(n.id); if (n.actionUrl) window.location.href = n.actionUrl; }} className={`block w-full rounded-xl border px-3 py-3 text-left ${!n.readAt ? "border-[#7ACD5D]/20 bg-[#F5FAF2]" : "border-black/8 bg-white hover:bg-black/[0.01]"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`text-sm ${!n.readAt ? "font-semibold text-brand-black" : "font-medium text-brand-black/80"}`}>{n.title}</p>
                  <p className="mt-1 text-xs text-brand-black/60">{n.message}</p>
                  <p className="mt-1 text-[10px] text-brand-black/40">{fmt(n.createdAt)}{n.orderReference ? ` · ${n.orderReference}` : ""}</p>
                </div>
                {!n.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#7ACD5D]" />}
              </div>
            </button>
          ))}
        </div>
      </div>

      {canSeeAudit && (<>
      <div className="pt-1">
        <h2 className="text-base font-semibold text-brand-black">Delivery & audit log</h2>
        <p className="text-sm text-brand-black/55">System delivery records for email/SMS/push/in-app channels. Filter <span className="font-medium text-brand-black/70">Push</span> + <span className="font-medium text-brand-black/70">Failed/Skipped</span> to debug missing push notifications (see failure reason).</p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-black/10 bg-white p-4 md:grid-cols-4">
        <input value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} placeholder="Search reference, type, title" className="h-10 rounded-xl border border-black/10 px-3 text-sm outline-none focus:border-accent/40" />
        <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="h-10 rounded-xl border border-black/10 px-3 text-sm bg-white">
          <option value="">All statuses</option>
          <option value="SENT">Sent</option>
          <option value="FAILED">Failed</option>
          <option value="PENDING">Pending</option>
          <option value="SKIPPED">Skipped</option>
        </select>
        <select value={channel} onChange={(e) => { setPage(1); setChannel(e.target.value); }} className="h-10 rounded-xl border border-black/10 px-3 text-sm bg-white">
          <option value="">All channels</option>
          <option value="IN_APP">In-app</option>
          <option value="PUSH">Push</option>
          <option value="EMAIL">Email</option>
          <option value="SMS">SMS</option>
        </select>
        <div className="flex items-center text-sm text-brand-black/60">{pagination ? `${pagination.total} record(s)` : ""}</div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        {isLoading ? (
          <div className="p-8 text-sm text-brand-black/60">Loading notifications...</div>
        ) : error ? (
          <div className="p-8 text-sm text-red-700">{error instanceof ApiClientError ? error.message : "Failed to load notifications."}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-brand-black/60">No notifications found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[#FAFAFA] text-left text-[11px] uppercase tracking-[0.14em] text-brand-black/50">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {items.map((n) => (
                  <tr key={n.id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap text-brand-black/70">{fmt(n.createdAt)}</td>
                    <td className="px-4 py-3"><div className="font-medium text-brand-black">{n.type}</div><div className="text-xs text-brand-black/50">{n.title}</div></td>
                    <td className="px-4 py-3 text-brand-black/70">{n.channel}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge(n.status)}`}>{n.status}</span>
                      {n.failureReason && <div className="mt-1 max-w-xs text-xs text-red-700">{n.failureReason}</div>}
                    </td>
                    <td className="px-4 py-3 text-brand-black/70">{n.orderReference ?? "—"}</td>
                    <td className="px-4 py-3 max-w-md text-brand-black/70">{n.message}</td>
                    <td className="px-4 py-3">
                      {(n.status === "FAILED" || n.status === "SKIPPED") && n.channel !== "IN_APP" ? (
                        <button
                          type="button"
                          onClick={() => retry.mutate(n.id)}
                          disabled={retry.isPending}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-3 py-1.5 text-xs font-semibold text-brand-black hover:bg-black/[0.03] disabled:opacity-50"
                        >
                          <RefreshCw size={13} /> Retry
                        </button>
                      ) : (
                        <span className="text-xs text-brand-black/35">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-black disabled:opacity-40">Previous</button>
          <p className="text-sm text-brand-black/60">Page {pagination.page} of {pagination.pages}</p>
          <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-black disabled:opacity-40">Next</button>
        </div>
      )}
      </>)}
    </div>
  );
}
