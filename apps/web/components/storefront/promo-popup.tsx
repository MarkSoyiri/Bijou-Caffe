"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, CalendarDays, Clock3, MapPin, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";

type PromoEvent = {
  id: string;
  title: string;
  description: string | null;
  fullDescription?: string | null;
  category?: string | null;
  image: string | null;
  startDate?: string | null;
  endDate?: string | null;
  startTime: string | null;
  endTime: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  ctaUrl?: string | null;
  location?: string | null;
  displayDelaySeconds?: number;
  displayFrequency?: "EVERY_VISIT" | "ONCE_PER_SESSION" | "ONCE_PER_DAY" | "ONCE_UNTIL_EVENT_ENDS" | "EVERY_LAUNCH";
  minIntervalMinutes?: number;
  reappearAfterDismiss?: boolean;
  popupStyle?: "DEFAULT" | "OVERLAY_BANNER_ALERT";
  ctaShowPill?: boolean;
  ctaTargetType?: "NONE" | "CUSTOM_URL" | "MENU_ITEM" | "CATEGORY" | "RESERVATIONS" | "EVENT_PAGE";
  ctaTargetValue?: string | null;
  ctaTheme?: "GREEN" | "CREAM" | "ESPRESSO";
};

const LAST_SHOWN_KEY = "bijou_promo_last_shown_at";

function storageKey(event: PromoEvent, suffix: string) {
  return `bijou_promo_${event.id}_${suffix}`;
}

function isInternal(href: string) {
  return href.startsWith("/");
}

function canShow(event: PromoEvent, now: number) {
  const freq = event.displayFrequency || "ONCE_PER_SESSION";
  const minInterval = Math.max(0, event.minIntervalMinutes || 0);
  const lastGlobal = Number(localStorage.getItem(LAST_SHOWN_KEY) || "0");
  if (minInterval > 0 && lastGlobal && now - lastGlobal < minInterval * 60_000) return false;

  // If user clicked CTA, don't immediately re-show on the next page/navigation in this session.
  if (sessionStorage.getItem(storageKey(event, "cta_interacted_session"))) return false;

  const dismissedAt = Number(localStorage.getItem(storageKey(event, "dismissed_at")) || "0");
  if (dismissedAt && !event.reappearAfterDismiss && freq !== "EVERY_VISIT" && freq !== "EVERY_LAUNCH") return false;

  if (freq === "EVERY_VISIT" || freq === "EVERY_LAUNCH") return true;
  if (freq === "ONCE_PER_SESSION") return !sessionStorage.getItem(storageKey(event, "shown_session"));
  if (freq === "ONCE_PER_DAY") {
    const last = Number(localStorage.getItem(storageKey(event, "shown_day")) || "0");
    return !last || now - last > 24 * 60 * 60 * 1000;
  }
  if (freq === "ONCE_UNTIL_EVENT_ENDS") {
    return !localStorage.getItem(storageKey(event, "shown_until_end"));
  }
  return true;
}

function markShown(event: PromoEvent, now: number) {
  localStorage.setItem(LAST_SHOWN_KEY, String(now));
  const freq = event.displayFrequency || "ONCE_PER_SESSION";
  if (freq === "ONCE_PER_SESSION") sessionStorage.setItem(storageKey(event, "shown_session"), "1");
  if (freq === "ONCE_PER_DAY") localStorage.setItem(storageKey(event, "shown_day"), String(now));
  if (freq === "ONCE_UNTIL_EVENT_ENDS") localStorage.setItem(storageKey(event, "shown_until_end"), "1");
}

function markDismissed(event: PromoEvent, now: number) {
  localStorage.setItem(storageKey(event, "dismissed_at"), String(now));
}

function markCtaInteracted(event: PromoEvent) {
  sessionStorage.setItem(storageKey(event, "cta_interacted_session"), "1");
}

function formatDateRange(start?: string | null, end?: string | null) {
  if (!start && !end) return null;
  const fmt = (v: string) => new Date(v).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  if (start && end) {
    const a = fmt(start);
    const b = fmt(end);
    return a === b ? a : `${a} - ${b}`;
  }
  return fmt((start || end)!);
}

function resolveCtaHref(event: PromoEvent): string | null {
  const t = event.ctaTargetType || "CUSTOM_URL";
  const v = event.ctaTargetValue?.trim();
  if (t === "NONE") return null;
  if (t === "RESERVATIONS") return "/reservations";
  if (t === "MENU_ITEM" && v) return `/menu?item=${encodeURIComponent(v)}`;
  if (t === "CATEGORY" && v) return `/menu?category=${encodeURIComponent(v)}`;
  if (t === "EVENT_PAGE" && v) return `/events/${encodeURIComponent(v)}`;
  if (t === "CUSTOM_URL") return v || event.ctaUrl || event.ctaHref || null;
  return event.ctaUrl || event.ctaHref || null;
}

const themeClasses: Record<string, string> = {
  GREEN: "bg-[#7ACD5D] text-[#080808] hover:bg-[#6bb84f]",
  CREAM: "bg-[#E8D8BD] text-[#35200F] hover:bg-[#dcc9a8]",
  ESPRESSO: "bg-[#35200F] text-[#F4F0EA] hover:bg-[#4a2d18]",
};

export function PromoPopup() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [items, setItems] = useState<PromoEvent[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const impressedRef = useRef<Set<string>>(new Set());

  const event = items[index] ?? null;

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/rider")) return;
    let cancelled = false;
    let innerTimer: number | undefined;
    const timer = window.setTimeout(async () => {
      try {
        const data = await apiFetch<{ events: PromoEvent[] }>(`/events/popups?path=${encodeURIComponent(pathname)}`);
        if (cancelled) return;
        const now = Date.now();
        const eligible = (data.events || []).filter((e) => canShow(e, now));
        if (!eligible.length) return;
        const first = eligible[0];
        const delayMs = Math.max(0, (first.displayDelaySeconds ?? 2) * 1000);
        innerTimer = window.setTimeout(() => {
          if (cancelled) return;
          setItems(eligible);
          setIndex(0);
          setOpen(true);
          eligible.forEach((e) => markShown(e, Date.now()));
        }, delayMs);
      } catch {
        // silent
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (innerTimer) window.clearTimeout(innerTimer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open || !event) return;
    if (impressedRef.current.has(event.id)) return;
    impressedRef.current.add(event.id);
    const unique = !localStorage.getItem(storageKey(event, "impressed"));
    if (unique) localStorage.setItem(storageKey(event, "impressed"), "1");
    apiFetch(`/events/${event.id}/track/impression`, { method: "POST", body: JSON.stringify({ unique }) }).catch(() => {});
  }, [open, event]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open || items.length <= 1 || reduceMotion) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % items.length), 5000);
    return () => window.clearTimeout(t);
  }, [open, items.length, index, reduceMotion]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    const now = Date.now();
    // Suppress the whole promo queue for this session after an explicit close.
    items.forEach((e) => {
      markDismissed(e, now);
      markCtaInteracted(e);
    });
    if (event) {
      apiFetch(`/events/${event.id}/track/dismissal`, { method: "POST" }).catch(() => {});
    }
    setOpen(false);
  }

  async function onCtaClick() {
    if (!event) return;
    const now = Date.now();
    // Suppress the whole promo queue for this session after CTA interaction.
    items.forEach((e) => {
      markDismissed(e, now);
      markCtaInteracted(e);
    });
    apiFetch(`/events/${event.id}/track/cta`, { method: "POST" }).catch(() => {});
    const href = resolveCtaHref(event);
    setOpen(false);
    if (!href) return;
    if (isInternal(href)) {
      router.push(href);
    } else {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  }

  const ctaHrefResolved = event ? resolveCtaHref(event) : null;
  const dateLabel = useMemo(() => formatDateRange(event?.startDate, event?.endDate), [event?.startDate, event?.endDate]);
  const hasMultiple = items.length > 1;
  const isOverlayBanner = event?.popupStyle === "OVERLAY_BANNER_ALERT";
  const showPill = event?.ctaShowPill !== false && !!ctaHrefResolved;
  const ctaLabelText = event?.ctaLabel || "ORDER NOW";
  const themeKey = event?.ctaTheme || "GREEN";
  const pillClass = themeClasses[themeKey] || themeClasses.GREEN;

  return (
    <AnimatePresence>
      {open && event && (
        <motion.div
          className="fixed inset-0 z-[12000] flex items-center justify-center p-4 sm:p-6"
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={event.title}
        >
          <button className="absolute inset-0 bg-black/75 backdrop-blur-[2px]" aria-label="Close promotion" onClick={close} />
          {isOverlayBanner ? (
            <motion.div
              className="relative z-10 flex w-full max-w-[920px] flex-col items-center gap-4 px-2 sm:gap-5"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={event.id}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full flex-col items-center gap-4 sm:gap-5"
                >
                  <div className="relative w-full max-w-[92vw] sm:max-w-[560px] md:max-w-[680px]">
                    <div
                      className="relative overflow-hidden rounded-2xl bg-[#111] shadow-2xl cursor-pointer"
                      style={{ aspectRatio: "4 / 4.8" }}
                      onClick={() => {
                        if (ctaHrefResolved) onCtaClick();
                      }}
                      role={ctaHrefResolved ? "button" : undefined}
                      tabIndex={ctaHrefResolved ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (ctaHrefResolved && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          onCtaClick();
                        }
                      }}
                    >
                      {event.image ? (
                        <Image src={event.image} alt={event.title} fill sizes="(max-width: 640px) 92vw, 680px" className="object-cover" priority />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-[#1f1f1f] to-[#0c0c0c]" />
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          close();
                        }}
                        className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                        aria-label="Close"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                  {showPill && (
                    <button
                      type="button"
                      onClick={onCtaClick}
                      className={`inline-flex items-center justify-center rounded-full px-8 py-3.5 text-sm font-bold uppercase tracking-wide shadow-lg transition ${pillClass}`}
                    >
                      {ctaLabelText}
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-[1.75rem] bg-white text-brand-black shadow-2xl"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <button onClick={close} className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65 transition" aria-label="Close">
                <X size={16} />
              </button>
              <AnimatePresence mode="wait">
                <motion.div
                  key={event.id}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
              <div className="relative aspect-[4/4.5] w-full bg-[#111]">
                {event.image ? (
                  <Image src={event.image} alt={event.title} fill sizes="(max-width: 640px) 92vw, 440px" className="object-cover" priority />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#1f1f1f] to-[#0c0c0c]" />
                )}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/35 to-transparent" />
              </div>
              <div className="px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
                {event.category && <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">{event.category}</p>}
                <h2 className="mt-2 font-display text-[2rem] leading-[0.95] tracking-[0.01em] text-brand-black sm:text-[2.3rem]">{event.title}</h2>
                <p className="mt-3 text-sm leading-6 text-brand-black/80">{event.description || event.fullDescription || ""}</p>
                {(dateLabel || event.startTime || event.endTime || event.location) && (
                  <div className="mt-4 space-y-1.5 text-xs text-brand-black/80">
                    {dateLabel && (
                      <div className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-accent" />
                        <span>{dateLabel}</span>
                      </div>
                    )}
                    {(event.startTime || event.endTime) && (
                      <div className="flex items-center gap-2">
                        <Clock3 size={14} className="text-accent" />
                        <span>
                          {event.startTime || ""}
                          {event.startTime && event.endTime ? " - " : ""}
                          {event.endTime || ""}
                        </span>
                      </div>
                    )}
                    {event.location && (
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-accent" />
                        <span>{event.location}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="mt-6 flex flex-col gap-3">
                  {showPill && ctaHrefResolved ? (
                    <button
                      type="button"
                      onClick={onCtaClick}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition ${pillClass}`}
                    >
                      {ctaLabelText} <ArrowRight size={16} />
                    </button>
                  ) : null}
                  <button type="button" onClick={close} className="inline-flex w-full items-center justify-center rounded-full border border-black/15 px-6 py-3 text-sm font-semibold text-brand-black/80 transition hover:bg-black/[0.03]">
                    Maybe later
                  </button>
                </div>
                {hasMultiple && (
                  <div className="mt-5 flex items-center justify-between">
                    <button type="button" aria-label="Previous promotion" onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-brand-black/80 hover:bg-black/[0.03]">
                      <ChevronLeft size={16} />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {items.map((_, i) => (
                        <button key={i} type="button" aria-label={`Promotion ${i + 1}`} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-5 bg-accent" : "w-2 bg-black/20"}`} />
                      ))}
                    </div>
                    <button type="button" aria-label="Next promotion" onClick={() => setIndex((i) => (i + 1) % items.length)} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-brand-black/80 hover:bg-black/[0.03]">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
