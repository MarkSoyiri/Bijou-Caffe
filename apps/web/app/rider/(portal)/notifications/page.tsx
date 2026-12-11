"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { PushSettingsCard } from "@/components/notifications/push-settings-card";

type Notif = {
  id: string;
  title: string;
  message: string;
  orderReference?: string | null;
  actionUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
};

export default function RiderNotificationsPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const q = useQuery({
    queryKey: ["notifications", "rider-page"],
    queryFn: () => apiFetch<{ notifications: Notif[]; unreadCount: number; page: number; limit: number; total: number }>("/notifications?page=1&limit=50"),
    refetchInterval: 20000,
  });

  const markOne = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications"] }); void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); },
  });
  const markAll = useMutation({
    mutationFn: () => apiFetch("/notifications/read-all", { method: "POST" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications"] }); void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); },
  });

  const notifications = q.data?.notifications ?? [];

  function open(n: Notif) {
    if (!n.readAt) markOne.mutate(n.id);
    router.push(n.actionUrl || "/rider/deliveries");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-black/40">Rider</p>
          <h1 className="mt-2 font-display text-3xl text-brand-black">Notifications</h1>
          <p className="mt-1 text-sm text-brand-black/55">Delivery assignments and updates.</p>
        </div>
        <button type="button" onClick={() => markAll.mutate()} disabled={markAll.isPending || (q.data?.unreadCount ?? 0) === 0} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-black/75 hover:bg-black/[0.02] disabled:opacity-50">
          Mark all as read
        </button>
      </div>

      <PushSettingsCard compact />

      <div className="rounded-2xl border border-black/8 bg-white p-2 shadow-sm">
        {q.isLoading ? <p className="px-4 py-8 text-sm text-brand-black/55">Loading notifications...</p> : notifications.length === 0 ? (
          <p className="px-4 py-8 text-sm text-brand-black/55">No notifications yet.</p>
        ) : (
          <div className="space-y-1">
            {notifications.map((n) => (
              <button key={n.id} onClick={() => open(n)} className={`block w-full rounded-xl px-4 py-3 text-left transition hover:bg-black/[0.02] ${!n.readAt ? "bg-[#EEF7E8]/60" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm ${!n.readAt ? "font-semibold text-brand-black" : "font-medium text-brand-black/80"}`}>{n.title}</p>
                    <p className="mt-1 text-sm text-brand-black/60">{n.message}</p>
                    <p className="mt-1.5 text-[11px] text-brand-black/35">{new Date(n.createdAt).toLocaleString()}{n.orderReference ? ` · ${n.orderReference}` : ""}</p>
                  </div>
                  {!n.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#7ACD5D]" />}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
