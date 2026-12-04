"use client";

import { useEffect, useRef, useState } from "react";
import { BijouLoader } from "./bijou-loader";

let hasShownInitialLoader = false;

export function InitialLoader() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasShownInitialLoader && !startedRef.current) {
      setVisible(false);
      return;
    }

    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      setExiting(true);
    };

    if (!startedRef.current) {
      startedRef.current = true;
      hasShownInitialLoader = true;
    }

    // Exit as soon as the app is ready; no artificial delay.
    if (document.readyState === "complete") {
      requestAnimationFrame(finish);
    } else {
      window.addEventListener("load", finish, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", finish);
    };
  }, []);

  if (!visible) return null;

  return (
    <BijouLoader
      exiting={exiting}
      onAnimationEnd={(e) => {
        if (exiting && e.animationName === "bijou-loader-exit") setVisible(false);
      }}
    />
  );
}
