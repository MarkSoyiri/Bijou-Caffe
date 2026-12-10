"use client";

export type NotifySoundPrefs = {
  enabled: boolean;
};

const DEFAULT_ENABLED = false;

function storageKey(scope: string) {
  return `bijou-notify-sound:${scope}`;
}

export function getNotifySoundEnabled(scope: string): boolean {
  if (typeof window === "undefined") return DEFAULT_ENABLED;
  try {
    const v = window.localStorage.getItem(storageKey(scope));
    if (v === "1") return true;
    if (v === "0") return false;
    // Backward compat for kitchen.
    if (scope === "kitchen") {
      const legacy = window.localStorage.getItem("bijou-kitchen-sound");
      if (legacy === "1") return true;
      if (legacy === "0") return false;
    }
  } catch {}
  return DEFAULT_ENABLED;
}

export function setNotifySoundEnabled(scope: string, enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(scope), enabled ? "1" : "0");
    if (scope === "kitchen") window.localStorage.setItem("bijou-kitchen-sound", enabled ? "1" : "0");
  } catch {}
}

let audioCtx: AudioContext | null = null;
let unlocked = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

/**
 * Unlock audio after a user gesture. Safe to call many times.
 * Browsers (especially mobile/Safari) may block autoplay until interaction.
 */
export async function unlockNotifyAudio(): Promise<void> {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    // Play a near-silent buffer to satisfy gesture requirements.
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    unlocked = true;
  } catch {
    // Ignore; next gesture may succeed.
  }
}

export function installNotifyAudioUnlock() {
  if (typeof window === "undefined") return () => {};
  const handler = () => { void unlockNotifyAudio(); };
  const opts: AddEventListenerOptions = { capture: true, passive: true };
  window.addEventListener("pointerdown", handler, opts);
  window.addEventListener("keydown", handler, opts);
  window.addEventListener("touchstart", handler, opts);
  return () => {
    window.removeEventListener("pointerdown", handler, opts as any);
    window.removeEventListener("keydown", handler, opts as any);
    window.removeEventListener("touchstart", handler, opts as any);
  };
}

export async function playNotifySound(scope: string): Promise<boolean> {
  if (!getNotifySoundEnabled(scope)) return false;
  const ctx = getCtx();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") {
      // Best-effort resume (works if we were unlocked by gesture).
      await ctx.resume();
    }
    if (ctx.state !== "running") return false;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    // Two-tone chime to be noticeable but not harsh.
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.setValueAtTime(880, now);
    o1.connect(gain);
    o1.start(now);
    o1.stop(now + 0.16);

    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.setValueAtTime(1174.66, now + 0.16);
    o2.connect(gain);
    o2.start(now + 0.16);
    o2.stop(now + 0.38);

    unlocked = true;
    return true;
  } catch {
    return false;
  }
}

export function canUseBrowserNotifications() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getBrowserNotificationPermission(): NotificationPermission | "unsupported" {
  if (!canUseBrowserNotifications()) return "unsupported";
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!canUseBrowserNotifications()) return "unsupported";
  try {
    if (Notification.permission === "default") {
      return await Notification.requestPermission();
    }
    return Notification.permission;
  } catch {
    return Notification.permission;
  }
}

export async function showBrowserNotification(title: string, options?: NotificationOptions & { url?: string }) {
  if (!canUseBrowserNotifications()) return false;
  if (Notification.permission !== "granted") return false;
  const { url, ...rest } = options || {};
  try {
    // Prefer service worker registration so it works more consistently.
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          icon: "/icons/icon-192x192.png",
          badge: "/icons/icon-192x192.png",
          tag: (rest as any).tag,
          renotify: Boolean((rest as any).renotify ?? (rest as any).tag),
          silent: false,
          data: { url: url || "/notifications" },
          ...(rest as any),
        } as any);
        return true;
      }
    }
    const n = new Notification(title, { ...rest });
    n.onclick = () => {
      try { window.focus(); } catch {}
      if (url) window.location.href = url;
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
