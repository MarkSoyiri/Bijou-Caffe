"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

const LAUNCH_KEY = "bijou:launch-splash-shown";

/**
 * True only when the site is running as an installed app (home-screen icon,
 * standalone window). Regular browser tabs never see the launch splash.
 */
function isStandalonePwa() {
  if (typeof window === "undefined") return false;

  const matches = (query: string) => {
    try {
      return window.matchMedia?.(query).matches ?? false;
    } catch {
      return false;
    }
  };

  return (
    matches("(display-mode: standalone)") ||
    matches("(display-mode: fullscreen)") ||
    matches("(display-mode: minimal-ui)") ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Marks the current app launch so the splash is shown once per cold start and
 * never again on reloads, in-app navigations, or the OAuth redirect back.
 */
function claimFirstLaunch() {
  try {
    if (window.sessionStorage.getItem(LAUNCH_KEY) === "1") return false;
    window.sessionStorage.setItem(LAUNCH_KEY, "1");
    return true;
  } catch {
    // Storage blocked: rather skip the splash than show it on every page.
    return false;
  }
}

export function PwaLaunchSplash() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || startedRef.current) return;
    startedRef.current = true;

    if (!isStandalonePwa()) return;
    if (!claimFirstLaunch()) return;

    setVisible(true);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let cancelled = false;
    let readyFired = false;
    let minElapsed = false;
    let minTimer: number | undefined;
    let hardTimer: number | undefined;

    const tryExit = () => {
      if (!cancelled && readyFired && minElapsed) setExiting(true);
    };

    const onReady = () => {
      if (cancelled || readyFired) return;
      readyFired = true;
      // Paint the first real frame before starting the zoom-out.
      requestAnimationFrame(() => requestAnimationFrame(tryExit));
    };

    minTimer = window.setTimeout(() => {
      minElapsed = true;
      tryExit();
    }, 1600);

    // Never hold the user hostage if `load` never fires.
    hardTimer = window.setTimeout(() => {
      if (!cancelled) setExiting(true);
    }, 3200);

    if (document.readyState === "complete") {
      onReady();
    } else {
      window.addEventListener("load", onReady, { once: true });
    }

    const unlock = () => {
      document.body.style.overflow = previousOverflow;
      try {
        window.dispatchEvent(new CustomEvent("bijou:pwa-splash-done"));
      } catch {}
    };

    return () => {
      cancelled = true;
      if (minTimer) window.clearTimeout(minTimer);
      if (hardTimer) window.clearTimeout(hardTimer);
      window.removeEventListener("load", onReady);
      unlock();
    };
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
      initial={{ opacity: 1 }}
      animate={exiting ? { opacity: 0, scale: reduceMotion ? 1 : 0.82 } : { opacity: 1, scale: 1 }}
      transition={{ duration: reduceMotion ? 0.15 : 0.95, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (!exiting) return;
        setVisible(false);
        document.body.style.overflow = "";
      }}
      aria-hidden="true"
    >
      <motion.div
        className="relative h-[100dvh] w-screen"
        initial={{ scale: reduceMotion ? 1 : 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 2.6, ease: [0.22, 1, 0.36, 1] }}
      >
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
      </motion.div>
    </motion.div>
  );
}
