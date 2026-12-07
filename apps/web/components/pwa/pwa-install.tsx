"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [updateReady, setUpdateReady] = useState<ServiceWorker | null>(null);
  const [updating, setUpdating] = useState(false);
  const applyingUpdateRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (isStandalone) setInstalled(true);

    let refreshing = false;
    let cleanupRegistration: (() => void) | undefined;
    // Only reload in response to a controller change that we triggered by
    // applying an update. The first service-worker activation also claims the
    // page (controllerchange), and reloading there would throw away forms.
    const onControllerChange = () => {
      if (!applyingUpdateRef.current || refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    const hasServiceWorker = "serviceWorker" in navigator;
    if (hasServiceWorker) {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      navigator.serviceWorker.register("/sw.js").then((reg) => {
        const checkForUpdate = () => { reg.update().catch(() => {}); };
        checkForUpdate();
        const interval = window.setInterval(checkForUpdate, 60 * 60 * 1000);

        const onVisible = () => { if (document.visibilityState === "visible") checkForUpdate(); };
        window.addEventListener("focus", checkForUpdate);
        document.addEventListener("visibilitychange", onVisible);

        const watchInstalling = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateReady(reg.waiting || worker);
            }
          });
        };

        const markReady = () => {
          if (reg.waiting && navigator.serviceWorker.controller) {
            setUpdateReady(reg.waiting);
            return;
          }
          if (reg.installing) watchInstalling(reg.installing);
        };
        markReady();

        reg.addEventListener("updatefound", () => {
          watchInstalling(reg.installing);
        });

        cleanupRegistration = () => {
          window.clearInterval(interval);
          window.removeEventListener("focus", checkForUpdate);
          document.removeEventListener("visibilitychange", onVisible);
        };
      }).catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      cleanupRegistration?.();
      if (hasServiceWorker) navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    try { await deferred.userChoice; } catch {}
    setDeferred(null);
  }

  function applyUpdate() {
    if (updating) return;
    setUpdating(true);
    applyingUpdateRef.current = true;
    try {
      sessionStorage.removeItem("bijou-sw-refreshed");
    } catch {}
    if (!updateReady) { window.location.reload(); return; }
    try { updateReady.postMessage({ type: "SKIP_WAITING" }); } catch { window.location.reload(); return; }
    // Fallback if controllerchange doesn't fire.
    setTimeout(() => window.location.reload(), 1500);
  }

  if (updateReady) {
    return (
      <div className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-[11000] mx-auto max-w-[360px] rounded-2xl border border-white/10 bg-[#111] p-4 text-white shadow-2xl md:inset-x-auto md:bottom-6 md:right-4 md:mx-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Update available</p>
        <p className="mt-2 pr-4 text-sm leading-6 text-white/85">A new version of BIJOU Caffe is ready.</p>
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={applyUpdate}
            disabled={updating}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#587a46] active:scale-[0.98] disabled:opacity-70 [touch-action:manipulation]"
          >
            <RefreshCw size={15} className={updating ? "animate-spin" : ""} />
            {updating ? "Updating..." : "Update now"}
          </button>
          <button
            onClick={() => setUpdateReady(null)}
            disabled={updating}
            className="inline-flex items-center rounded-full px-3 py-2 text-sm font-medium text-white/70 transition hover:text-white disabled:opacity-50"
          >
            Later
          </button>
        </div>
      </div>
    );
  }

  if (installed || dismissed || !deferred) return null;

  return (
    <div className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-[11000] mx-auto max-w-[360px] rounded-2xl border border-white/10 bg-[#111] p-4 text-white shadow-2xl md:inset-x-auto md:bottom-6 md:right-4 md:mx-0">
      <button onClick={() => setDismissed(true)} aria-label="Dismiss install prompt" className="absolute right-2 top-2 rounded-md p-1 text-white/80 hover:text-white [touch-action:manipulation]">
        <X size={14} />
      </button>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Install app</p>
      <p className="mt-2 pr-4 text-sm leading-6 text-white/85">Install BIJOU Caffe for a faster, app-like experience.</p>
      <button onClick={install} className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#587a46] active:scale-[0.98] [touch-action:manipulation]">
        <Download size={15} /> Install
      </button>
    </div>
  );
}
