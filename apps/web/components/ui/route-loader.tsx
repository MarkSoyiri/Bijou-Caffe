"use client";

import { useState } from "react";
import { BijouLoader } from "./bijou-loader";

export function RouteLoader() {
  const [show] = useState(() => {
    if (typeof document === "undefined") return false;
    const initial = document.querySelector(".bijou-loader:not(.bijou-loader-exit)");
    return !initial;
  });

  if (!show) return null;
  return <BijouLoader />;
}
