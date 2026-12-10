"use client";

import { apiFetch } from "./api";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function isPushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function getPushStatus() {
  return apiFetch<{ subscribed: boolean; activeCount: number; lastUpdatedAt: string | null; configured: boolean }>("/notifications/push/status");
}

export async function getCurrentBrowserSubscription() {
  if (!isPushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function enablePushNotifications() {
  if (!isPushSupported()) throw new Error("Push notifications are not supported on this browser/device.");
  if (Notification.permission === "denied") throw new Error("Browser notifications are blocked. Enable them in your browser/site settings, then try again.");

  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notification permission was not granted.");

  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  const existing = await reg.pushManager.getSubscription();
  let subscription = existing;

  if (!subscription) {
    const { publicKey, configured } = await apiFetch<{ publicKey: string | null; configured: boolean }>("/notifications/push/vapid-public-key");
    if (!configured || !publicKey) throw new Error("Push notifications are not configured on the server yet.");
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const json = subscription.toJSON() as any;
  const endpoint = subscription.endpoint;
  const p256dh = json?.keys?.p256dh;
  const auth = json?.keys?.auth;
  if (!endpoint || !p256dh || !auth) throw new Error("Browser returned an invalid push subscription.");

  await apiFetch("/notifications/push/subscribe", {
    method: "POST",
    body: JSON.stringify({
      endpoint,
      keys: { p256dh, auth },
      expirationTime: subscription.expirationTime ?? null,
      deviceLabel: navigator.platform || null,
    }),
  });

  return { ok: true as const };
}

export async function disablePushNotifications() {
  if (!isPushSupported()) return { ok: true as const };
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    try {
      await apiFetch("/notifications/push/unsubscribe", {
        method: "POST",
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
    } catch {
      // Still unsubscribe locally so user can turn it off on this device.
    }
    try { await sub.unsubscribe(); } catch {}
  }
  return { ok: true as const };
}
