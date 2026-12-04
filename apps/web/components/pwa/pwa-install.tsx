"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (isStandalone) setInstalled(true);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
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

  if (installed || dismissed || !deferred) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    try { await deferred.userChoice; } catch {}
    setDeferred(null);
  }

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
