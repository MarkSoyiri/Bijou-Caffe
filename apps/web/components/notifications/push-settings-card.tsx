"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPushStatus,
  isPushSupported,
  sendLocalTestNotification,
  sendServerTestPush,
  syncPushSubscriptionIfGranted,
} from "@/lib/push";

export function PushSettingsCard({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<"idle" | "loading" | "enabling" | "disabling" | "enabled" | "unsupported" | "denied" | "error">("loading");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "error">("info");
  const [testing, setTesting] = useState<"local" | "server" | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isPushSupported()) { if (!cancelled) setStatus("unsupported"); return; }
      if (typeof Notification !== "undefined" && Notification.permission === "denied") { if (!cancelled) setStatus("denied"); return; }
      try {
        const s = await getPushStatus();
        if (cancelled) return;
        setConfigured(s.configured);
        const granted = typeof Notification !== "undefined" && Notification.permission === "granted";
        if (s.subscribed && granted) {
          setStatus("enabled");
          // Best-effort sync keeps server record fresh (role/user/device changes).
          void syncPushSubscriptionIfGranted();
          return;
        }
        // If browser permission is granted and local subscription exists but server has no record, sync it.
        if (granted && s.configured) {
          const reg = await navigator.serviceWorker.ready.catch(() => null);
          const local = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
          if (local) {
            const synced = await syncPushSubscriptionIfGranted();
            if (!cancelled && synced.synced) {
              setStatus("enabled");
              return;
            }
          }
        }
        if (!cancelled) setStatus("idle");
      } catch {
        if (!cancelled) setStatus("idle");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function enable() {
    setMessage(null);
    setMessageTone("info");
    setStatus("enabling");
    try {
      await enablePushNotifications();
      setStatus("enabled");
      setMessage("Push notifications enabled on this device.");
    } catch (e: any) {
      if (typeof Notification !== "undefined" && Notification.permission === "denied") setStatus("denied");
      else setStatus("error");
      setMessageTone("error");
      setMessage(e?.message || "Could not enable push notifications.");
    }
  }

  async function disable() {
    setMessage(null);
    setMessageTone("info");
    setStatus("disabling");
    try {
      await disablePushNotifications();
      setStatus("idle");
      setMessage("Push notifications disabled on this device.");
    } catch (e: any) {
      setStatus("error");
      setMessageTone("error");
      setMessage(e?.message || "Could not disable push notifications.");
    }
  }

  async function testLocal() {
    setMessage(null);
    setMessageTone("info");
    setTesting("local");
    try {
      await sendLocalTestNotification();
      setMessage("Test system notification sent. If you didn't see it, check your device/browser notification settings.");
    } catch (e: any) {
      setMessageTone("error");
      setMessage(e?.message || "Could not send test notification.");
    } finally {
      setTesting(null);
    }
  }

  async function testServer() {
    setMessage(null);
    setMessageTone("info");
    setTesting("server");
    try {
      const res = await sendServerTestPush();
      if (res.sent > 0) {
        setMessage("Server test push sent. It should arrive as a system notification shortly (it may be suppressed if this app is currently focused).");
      } else {
        setMessageTone("error");
        setMessage(res.message || "Server push was not delivered. Make sure push is enabled on this device.");
      }
    } catch (e: any) {
      setMessageTone("error");
      setMessage(e?.message || "Could not send server test push.");
    } finally {
      setTesting(null);
    }
  }

  const canTestLocal = typeof window !== "undefined" && isPushSupported() && typeof Notification !== "undefined" && Notification.permission === "granted";

  return (
    <div className={compact ? "rounded-2xl border border-black/10 bg-white p-4" : "rounded-xl border border-[#dbe7d3] bg-[#f7faf4] px-4 py-4"}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-brand-black">Push notifications</p>
          <p className="mt-1 text-[12px] leading-6 text-brand-black/60">
            Get order and delivery alerts even when this app is closed (where supported).
          </p>
        </div>
        <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${status === "enabled" ? "bg-[#eef7e8] text-[#4D8A39]" : "bg-black/[0.04] text-brand-black/45"}`}>
          {status === "enabled" ? <Bell size={16} /> : <BellOff size={16} />}
        </span>
      </div>

      {status === "loading" ? (
        <p className="mt-3 text-[12px] text-brand-black/50">Checking notification status...</p>
      ) : status === "unsupported" ? (
        <p className="mt-3 text-[12px] text-brand-black/60">This browser/device does not support push notifications.</p>
      ) : status === "denied" ? (
        <p className="mt-3 text-[12px] text-red-700">Browser notifications are blocked. Enable them in your browser/site settings, then try again.</p>
      ) : configured === false ? (
        <div className="mt-3">
          <p className="text-[12px] text-brand-black/60">Push notifications are not configured on the server yet.</p>
          {canTestLocal ? (
            <button type="button" onClick={() => void testLocal()} disabled={testing !== null} className="mt-3 inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-[12px] font-semibold text-brand-black/70 hover:bg-black/[0.02] disabled:opacity-60">
              {testing === "local" ? "Sending test..." : "Send test notification"}
            </button>
          ) : null}
        </div>
      ) : status === "enabled" || status === "disabling" ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[12px] font-medium text-[#3F6A33]">Enabled on this device.</p>
            <button type="button" onClick={() => void disable()} disabled={testing !== null || status === "disabling"} className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-[12px] font-semibold text-brand-black/75 hover:bg-black/[0.02] disabled:opacity-60">
              {status === "disabling" ? "Disabling..." : "Disable"}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void testLocal()} disabled={testing !== null || status === "disabling"} className="inline-flex items-center justify-center rounded-full border border-[#cfe3c2] bg-[#f4f9ef] px-4 py-2 text-[12px] font-semibold text-[#3F6A33] hover:bg-[#ebf5e3] disabled:opacity-60">
              {testing === "local" ? "Sending test..." : "Send test notification"}
            </button>
            <button type="button" onClick={() => void testServer()} disabled={testing !== null || status === "disabling"} className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-[12px] font-semibold text-brand-black/70 hover:bg-black/[0.02] disabled:opacity-60">
              {testing === "server" ? "Sending..." : "Test server push"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void enable()} disabled={status === "enabling" || testing !== null} className="inline-flex items-center justify-center rounded-full bg-[#0D0D0D] px-4 py-2 text-[12px] font-semibold text-white hover:bg-black/85 disabled:opacity-60">
            {status === "enabling" ? "Enabling..." : "Enable push notifications"}
          </button>
          {canTestLocal ? (
            <button type="button" onClick={() => void testLocal()} disabled={testing !== null || status === "enabling"} className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-[12px] font-semibold text-brand-black/70 hover:bg-black/[0.02] disabled:opacity-60">
              {testing === "local" ? "Sending test..." : "Send test notification"}
            </button>
          ) : null}
        </div>
      )}

      {message && <p className={`mt-2 text-[12px] ${messageTone === "error" || status === "error" || status === "denied" ? "text-red-700" : "text-brand-black/60"}`}>{message}</p>}
    </div>
  );
}
