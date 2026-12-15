"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { connectSocket } from "@/lib/socket";
import { getNotifySoundEnabled, installNotifyAudioUnlock, playNotifySound, showBrowserNotification } from "@/lib/notify-sound";

type Notif = {
  id: string;
  type: string;
  title: string;
  message: string;
  orderReference?: string | null;
  actionUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
};

export function StaffNotificationBell({ scope, href = "/admin/notifications" }: { scope: "admin" | "kitchen" | "rider"; href?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const unreadQ = useQuery({
    queryKey: ["notifications-unread-count"],
    queryFn: () => apiFetch<{ unreadCount: number }>("/notifications/unread-count"),
    refetchInterval: 20000,
  });
  const listQ = useQuery({
    queryKey: ["notifications", "bell"],
    queryFn: () => apiFetch<{ notifications: Notif[] }>("/notifications?page=1&limit=12"),
    refetchInterval: 30000,
  });

  const unreadCount = unreadQ.data?.unreadCount ?? 0;
  const notifications = listQ.data?.notifications ?? [];

  useEffect(() => { installNotifyAudioUnlock(); }, []);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;
    const onNew = (payload: { notification: Notif; unreadCount: number }) => {
      qc.setQueryData(["notifications-unread-count"], { unreadCount: payload.unreadCount });
      qc.setQueryData(["notifications", "bell"], (old: any) => {
        const prev = old?.notifications ?? [];
        if (prev.some((n: Notif) => n.id === payload.notification.id)) return old;
        return { ...old, notifications: [payload.notification, ...prev].slice(0, 12) };
      });
      window.dispatchEvent(new CustomEvent("bijou:notification-new", { detail: payload.notification }));
      // sound/browser only for genuinely new notifications after initial load and not for duplicates
      if (initializedRef.current && !seenIdsRef.current.has(payload.notification.id)) {
        seenIdsRef.current.add(payload.notification.id);
        if (getNotifySoundEnabled(scope)) void playNotifySound(scope);
        const target = payload.notification.actionUrl || href;
        const tag = `bijou-notif-${payload.notification.id}`;
        void showBrowserNotification(payload.notification.title, {
          body: payload.notification.message,
          tag,
          url: target,
        });
      } else {
        seenIdsRef.current.add(payload.notification.id);
      }
    };
    const onCount = (payload: { unreadCount: number }) => {
      qc.setQueryData(["notifications-unread-count"], { unreadCount: payload.unreadCount });
    };
    socket.on("notification:new", onNew);
    socket.on("notification:unread_count", onCount);
    return () => {
      socket.off("notification:new", onNew);
      socket.off("notification:unread_count", onCount);
    };
  }, [qc, scope, href]);

  useEffect(() => {
    if (!listQ.data) return;
    for (const n of notifications) seenIdsRef.current.add(n.id);
    if (!initializedRef.current) initializedRef.current = true;
  }, [listQ.data, notifications]);

  const markOne = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); void qc.invalidateQueries({ queryKey: ["notifications"] }); },
  });
  const markAll = useMutation({
    mutationFn: () => apiFetch("/notifications/read-all", { method: "POST" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["notifications-unread-count"] }); void qc.invalidateQueries({ queryKey: ["notifications"] }); },
  });

  function openNotification(n: Notif) {
    if (!n.readAt) markOne.mutate(n.id);
    setOpen(false);
    const target = n.actionUrl || (n.orderReference ? (scope === "rider" ? "/rider/deliveries" : `/admin/orders?ref=${encodeURIComponent(n.orderReference)}`) : href);
    router.push(target);
  }

  const label = useMemo(() => unreadCount > 99 ? "99+" : String(unreadCount), [unreadCount]);

  return (
    <div ref={rootRef} className="relative">
      <button type="button" onClick={() => { setOpen((v) => !v); if (!open) { void unreadQ.refetch(); void listQ.refetch(); } }} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-brand-black hover:bg-black/[0.03]" aria-label="Notifications">
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{label}</span>}
      </button>

      {open && (
        <div className="absolute right-0 z-[70] mt-2 w-[min(92vw,380px)] rounded-2xl border border-black/10 bg-white shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b border-black/8 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-brand-black">Notifications</p>
              <p className="text-[11px] text-black/45">{unreadCount} unread</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => markAll.mutate()} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-black/60 hover:bg-black/[0.04]" disabled={markAll.isPending || unreadCount === 0}>
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </div>
          </div>
          <div className="max-h-[420px] overflow-y-auto p-2">
            {notifications.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-black/45">No notifications yet.</p>
            ) : notifications.map((n) => (
              <button key={n.id} type="button" onClick={() => openNotification(n)} className={`block w-full rounded-xl px-3 py-3 text-left transition hover:bg-black/[0.03] ${!n.readAt ? "bg-accent/[0.05]" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm ${!n.readAt ? "font-semibold text-brand-black" : "font-medium text-brand-black/80"}`}>{n.title}</p>
                    <p className="mt-1 text-xs leading-5 text-black/55">{n.message}</p>
                    <p className="mt-1.5 text-[10px] text-black/35">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  {!n.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                </div>
              </button>
            ))}
          </div>
          <div className="border-t border-black/8 p-2">
            <Link href={href} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-brand-black hover:bg-black/[0.03]">
              Open notification history <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
