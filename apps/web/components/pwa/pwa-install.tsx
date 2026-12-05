"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (isStandalone) setInstalled(true);

    let refreshing = false;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then((reg) => {
        // Check for updates on load and periodically.
        const checkForUpdate = () => { reg.update().catch(() => {}); };
        checkForUpdate();
        const interval = window.setInterval(checkForUpdate, 60 * 60 * 1000);

        const onVisible = () => { if (document.visibilityState === "visible") checkForUpdate(); };
        window.addEventListener("focus", checkForUpdate);
        document.addEventListener("visibilitychange", onVisible);

        const markReady = () => {
          if (reg.waiting && navigator.serviceWorker.controller) setUpdateReady(reg.waiting);
        };
        markReady();
        reg.addEventListener("updatefound", () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener("statechange", () => {
            if (next.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateReady(reg.waiting || next);
            }
          });
        });

        navigator.serviceWorker.addEventListener("message", (event) => {
          if (event.data?.type === "SW_ACTIVATED" || event.data?.type === "SW_UPDATED") {
            checkForUpdate();
          }
        });

        return () => {
          window.clearInterval(interval);
          window.removeEventListener("focus", checkForUpdate);
          document.removeEventListener("visibilitychange", onVisible);
        };
      }).catch(() => {});

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshing) return;
        const key = "bijou-sw-refreshed";
        if (sessionStorage.getItem(key) === "1") return;
        sessionStorage.setItem(key, "1");
        refreshing = true;
        window.location.reload();
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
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
    if (!updateReady) { window.location.reload(); return; }
    try { updateReady.postMessage({ type: "SKIP_WAITING" }); } catch {}
    // Fallback if SW doesn't respond.
    setTimeout(() => window.location.reload(), 800);
  }

  if (updateReady) {
    return (
      <div className="fixed bottom-20 right-4 z-[11000] max-w-[320px] rounded-2xl border border-white/10 bg-[#111] p-4 text-white shadow-2xl md:bottom-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Update available</p>
        <p className="mt-2 text-sm text-white/85">A new version of BIJOU Caffe is ready.</p>
        <button onClick={applyUpdate} className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-[#587a46]">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
    );
  }

  if (installed || dismissed || !deferred) return null;

  return (
    <div className="fixed bottom-20 right-4 z-[11000] max-w-[320px] rounded-2xl border border-white/10 bg-[#111] p-4 text-white shadow-2xl md:bottom-6">
      <button onClick={() => setDismissed(true)} aria-label="Dismiss install prompt" className="absolute right-2 top-2 rounded-md p-1 text-white/80 hover:text-white">
        <X size={14} />
      </button>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Install app</p>
      <p className="mt-2 pr-4 text-sm text-white/85">Install BIJOU Caffe for a faster, app-like experience.</p>
      <button onClick={install} className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-[#587a46]">
        <Download size={15} /> Install
      </button>
    </div>
  );
}
