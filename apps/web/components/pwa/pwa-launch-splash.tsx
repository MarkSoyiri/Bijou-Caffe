"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

let hasShownPwaLaunchSplash = false;

export function PwaLaunchSplash() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Only show on fresh app launch/page load in this runtime.
    if (hasShownPwaLaunchSplash && !startedRef.current) {
      setVisible(false);
      try {
        window.dispatchEvent(new CustomEvent("bijou:pwa-splash-done"));
      } catch {}
      return;
    }

    if (!startedRef.current) {
      startedRef.current = true;
      hasShownPwaLaunchSplash = true;
      setVisible(true);
    }

    let cancelled = false;
    const shownAt = Date.now();
    const minVisibleMs = 1400;
    const hardMaxMs = 2500;
    let readyFired = false;
    let minElapsed = false;
    let hardTimer: number | undefined;
    let minTimer: number | undefined;

    const tryExit = () => {
      if (cancelled) return;
      if (readyFired && minElapsed) {
        setExiting(true);
      }
    };

    const onReady = () => {
      if (cancelled || readyFired) return;
      readyFired = true;
      // ensure a couple of frames so paint is committed
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          tryExit();
        });
      });
    };

    minTimer = window.setTimeout(() => {
      minElapsed = true;
      tryExit();
    }, minVisibleMs);

    hardTimer = window.setTimeout(() => {
      if (cancelled) return;
      setExiting(true);
    }, hardMaxMs);

    if (document.readyState === "complete") {
      onReady();
    } else {
      window.addEventListener("load", onReady, { once: true });
    }

    return () => {
      cancelled = true;
      if (hardTimer) window.clearTimeout(hardTimer);
      if (minTimer) window.clearTimeout(minTimer);
      window.removeEventListener("load", onReady);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[13000] flex items-center justify-center bg-[#080808]"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        pointerEvents: exiting ? "none" : "auto",
      }}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 1 }}
      animate={exiting ? { opacity: 0, scale: reduceMotion ? 1 : 0.92 } : { opacity: 1, scale: 1 }}
      transition={{ duration: reduceMotion ? 0.15 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (exiting) {
          setVisible(false);
          try {
            window.dispatchEvent(new CustomEvent("bijou:pwa-splash-done"));
          } catch {}
        }
      }}
      aria-hidden="true"
    >
      <div className="relative h-[100dvh] w-screen">
        {/* Mobile portrait: cover to fill; desktop/wide: contain to avoid cropping artwork */}
        <Image
          src="/pwa-splash.jpg"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-center md:object-contain"
        />
      </div>
    </motion.div>
  );
}
