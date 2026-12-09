"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ChevronRight, Package } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
function formatDateTimeAccra(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" });
}

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  orderReference: string | null;
  channel: string;
  status: string;
  readAt: string | null;
  createdAt: string;
};

type NotificationsResponse = {
  notifications: NotificationItem[];
  unreadCount: number;
  pagination: { page: number; limit: number; total: number; pages: number };
};

type Prefs = { promotionalEmail: boolean; promotionalSms: boolean; transactionalEmail: boolean; transactionalInApp: boolean };

export function NotificationsPageClient() {
  const router = useRouter();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const { data: prefsData } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => apiFetch<{ preferences: Prefs }>("/notifications/preferences"),
    retry: false,
  });
  const savePrefs = useMutation({
    mutationFn: (body: Partial<Pick<Prefs, "promotionalEmail" | "promotionalSms">>) =>
      apiFetch<{ preferences: Prefs }>("/notifications/preferences", { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notification-preferences"] }); },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["notifications", page],
    queryFn: () => apiFetch<NotificationsResponse>(`/notifications?page=${page}&limit=20`),
    retry: false,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: () => apiFetch(`/notifications/read-all`, { method: "POST" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] });
    },
  });

  if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
    return (
      <main className="min-h-screen bg-[#F4F5F2] pt-28 pb-16">
        <div className="container-bijou max-w-3xl">
          <div className="rounded-3xl border border-black/10 bg-white p-8 text-center">
            <h1 className="font-display text-3xl text-brand-black">Sign in to view notifications</h1>
            <p className="mt-3 text-sm text-muted">Your order updates and account notifications will appear here.</p>
            <Link href="/login?next=%2Fnotifications" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white hover:bg-accent transition">Sign in</Link>
          </div>
        </div>
      </main>
    );
  }

  const items = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const pagination = data?.pagination;

  return (
    <main className="min-h-screen bg-[#F4F5F2] pt-28 pb-16">
      <div className="container-bijou max-w-3xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">Your account</p>
            <h1 className="mt-2 font-display text-4xl tracking-[0.01em] text-brand-black sm:text-5xl">Notifications</h1>
            <p className="mt-2 text-sm text-muted">Order updates and important account messages.</p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="inline-flex items-center gap-2 rounded-full border border-brand-black/10 bg-white px-4 py-2 text-[12px] font-semibold text-brand-black hover:bg-brand-offwhite transition disabled:opacity-60"
            >
              <CheckCheck size={14} />
              Mark all read
            </button>
          )}
        </div>

        <div className="mt-6 rounded-2xl border border-black/10 bg-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-brand-black">Notification preferences</h2>
              <p className="mt-1 text-[13px] leading-6 text-muted">Order, payment, delivery, and account security messages are always enabled.</p>
            </div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-3 text-brand-black/80">
                <input type="checkbox" checked={Boolean(prefsData?.preferences.promotionalEmail)} onChange={(e) => savePrefs.mutate({ promotionalEmail: e.target.checked })} disabled={savePrefs.isPending || !prefsData} />
                Promotional emails
              </label>
              <label className="flex items-center gap-3 text-brand-black/80">
                <input type="checkbox" checked={Boolean(prefsData?.preferences.promotionalSms)} onChange={(e) => savePrefs.mutate({ promotionalSms: e.target.checked })} disabled={savePrefs.isPending || !prefsData} />
                Promotional SMS
              </label>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-black/10 bg-white shadow-[0_10px_40px_-24px_rgba(0,0,0,0.12)]">
          {isLoading ? (
            <div className="px-6 py-10 text-center text-sm text-muted">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F4F5F2] text-brand-black/50">
                <Bell size={24} />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-brand-black">No notifications yet</h2>
              <p className="mt-2 text-sm text-muted">When your order status changes or your payment is confirmed, you&apos;ll see it here.</p>
              <Link href="/menu" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white hover:bg-accent transition">Browse menu</Link>
            </div>
          ) : (
            <ul className="divide-y divide-black/8">
              {items.map((n) => {
                const unread = !n.readAt;
                const href = n.orderReference ? `/tracking/${encodeURIComponent(n.orderReference)}` : null;
                const content = (
                  <div className={`flex items-start gap-4 px-5 py-4 sm:px-6 ${unread ? "bg-accent/[0.04]" : "bg-white"}`}>
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${unread ? "bg-accent/12 text-accent" : "bg-[#F4F5F2] text-brand-black/50"}`}>
                      <Package size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={`text-[14px] ${unread ? "font-semibold text-brand-black" : "font-medium text-brand-black/80"}`}>{n.title}</p>
                          <p className="mt-1 text-[13px] leading-6 text-muted">{n.message}</p>
                        </div>
                        {unread && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-brand-black/45">
                        <span>{formatDateTimeAccra(n.createdAt)}</span>
                        {n.orderReference && <span className="font-medium text-brand-black/55">Ref: {n.orderReference}</span>}
                      </div>
                    </div>
                    {href && <ChevronRight size={16} className="mt-3 shrink-0 text-brand-black/30" />}
                  </div>
                );

                return (
                  <li key={n.id}>
                    {href ? (
                      <button
                        type="button"
                        className="block w-full text-left hover:bg-black/[0.015] transition"
                        onClick={() => {
                          if (unread) markRead.mutate(n.id);
                          router.push(href);
                        }}
                      >
                        {content}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="block w-full text-left hover:bg-black/[0.015] transition"
                        onClick={() => { if (unread) markRead.mutate(n.id); }}
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {pagination && pagination.pages > 1 && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-black disabled:opacity-40">Previous</button>
            <p className="text-sm text-muted">Page {pagination.page} of {pagination.pages}</p>
            <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-black disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </main>
  );
}
