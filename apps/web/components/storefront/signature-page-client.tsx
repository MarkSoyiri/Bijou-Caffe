"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarDays, Clock3, Sparkles } from "lucide-react";
import type { Experience, Product, PublicEvent } from "@bijou/shared";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { Reveal } from "./reveal";
import { FanGallery, type FanGalleryItem } from "./fan-gallery";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function eventDayLabel(day: number | null | undefined) {
  return day == null ? "Special date" : `Every ${days[day]}`;
}

type GalleryExperience = Experience & { _fallback?: boolean };

const FALLBACK_EXPERIENCES: GalleryExperience[] = [
  {
    id: "fallback-signature-dining",
    slug: "signature-dining",
    title: "Signature Dining",
    description: "Standout plates, crafted with care and presented with the character of Bijou Caffe.",
    detailedDescription: null,
    mainImage: "https://res.cloudinary.com/cubiglnr/image/upload/v1796437994/bijou-caffe/site-media/signature-poster.jpg",
    galleryImages: [],
    videoUrl: null,
    displayOrder: 0,
    published: true,
    ctaLabel: "Explore Signature Menu",
    ctaHref: "/menu",
    associatedProductIds: [],
    eventId: null,
    associatedProducts: [],
    event: null,
    createdAt: "",
    updatedAt: "",
    _fallback: true,
  },
  {
    id: "fallback-taco-tuesday",
    slug: "taco-tuesday",
    title: "Taco Tuesday",
    description: "Make Tuesdays more exciting with delicious tacos, great flavours and good company at Bijou Caffe.",
    detailedDescription: null,
    mainImage: "https://res.cloudinary.com/cubiglnr/image/upload/v1796437996/bijou-caffe/site-media/tacotuesday-promo.jpg",
    galleryImages: [],
    videoUrl: null,
    displayOrder: 1,
    published: true,
    ctaLabel: "Explore Tacos",
    ctaHref: "/menu?category=quick-plates",
    associatedProductIds: [],
    eventId: null,
    associatedProducts: [],
    event: null,
    createdAt: "",
    updatedAt: "",
    _fallback: true,
  },
  {
    id: "fallback-game-night-friday",
    slug: "game-night-friday",
    title: "Game Night Friday",
    description: "Good food, great company and exciting games. Bring your friends and make it a night to remember at Bijou Caffe.",
    detailedDescription: null,
    mainImage: "https://res.cloudinary.com/cubiglnr/image/upload/v1796437978/bijou-caffe/site-media/gamenight.jpg",
    galleryImages: [],
    videoUrl: null,
    displayOrder: 2,
    published: true,
    ctaLabel: "Discover Games Night",
    ctaHref: "#signature-experiences",
    associatedProductIds: [],
    eventId: null,
    associatedProducts: [],
    event: null,
    createdAt: "",
    updatedAt: "",
    _fallback: true,
  },
];

function normalizeKind(exp: Experience) {
  const s = `${exp.slug} ${exp.title}`.toLowerCase();
  if (s.includes("signature")) return "signature";
  if (s.includes("taco")) return "taco";
  if (s.includes("game")) return "game";
  return "other";
}

function CompactMenuItem({ product }: { product: Product }) {
  return (
    <Link href={`/menu/${product.slug}`} className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-2.5 transition hover:border-accent/30 hover:bg-white/[0.04]">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white/5">
        {product.images?.[0] ? (
          <Image src={product.images[0]} alt={product.name} fill className="object-cover transition duration-500 group-hover:scale-[1.04]" sizes="56px" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-white">{product.name}</p>
        <p className="mt-0.5 text-[12px] font-semibold text-accent">{formatGhs(product.pricePesewas)}</p>
      </div>
      <ArrowRight size={14} className="shrink-0 text-white/30 transition group-hover:text-accent" />
    </Link>
  );
}

function resolveCta(exp: Experience) {
  const href = exp.ctaHref || "/menu";
  if (href.startsWith("/signature")) return "#signature-experiences";
  return href;
}

export function SignaturePageClient() {
  const reduceMotion = useReducedMotion();

  const experiencesQuery = useQuery({
    queryKey: ["public-experiences"],
    queryFn: () => apiFetch<{ experiences: Experience[] }>("/experiences"),
    retry: 1,
  });

  const { data: signatureProductData, isLoading: productsLoading } = useQuery({
    queryKey: ["signature-products"],
    queryFn: () => apiFetch<{ items: Product[] }>("/products?signature=true&limit=12"),
  });

  const { data: eventData } = useQuery({
    queryKey: ["signature-events"],
    queryFn: () => apiFetch<{ events: PublicEvent[] }>("/events/signature"),
  });

  const signatureProducts = signatureProductData?.items ?? [];
  const signatureEvents = (eventData?.events ?? []).filter((e) => e.enabled);
  const promoEvents = signatureEvents.filter((e) => e.promotion?.enabled);

  const experiences: GalleryExperience[] = useMemo(() => {
    const apiExps = experiencesQuery.data?.experiences ?? [];
    if (apiExps.length > 0) return apiExps;
    if (experiencesQuery.isLoading) return [];
    // fallback: merge event info into fallback cards
    return FALLBACK_EXPERIENCES.map((f) => {
      const ev = signatureEvents.find((e) => {
        const k = normalizeKind(f);
        if (k === "taco") return e.slug.includes("taco") || /taco/i.test(e.title);
        if (k === "game") return e.slug.includes("game") || /game/i.test(e.title);
        return false;
      });
      if (!ev) return f;
      return {
        ...f,
        title: ev.title || f.title,
        description: ev.description || f.description,
        ctaLabel: ev.ctaLabel || f.ctaLabel,
        ctaHref: ev.ctaHref || f.ctaHref,
        event: ev,
      };
    });
  }, [experiencesQuery.data, experiencesQuery.isLoading, signatureEvents]);

  const [activeExperience, setActiveExperience] = useState(0);
  const safeActive = Math.min(activeExperience, Math.max(0, experiences.length - 1));
  const activeExp = experiences[safeActive];

  const galleryItems: FanGalleryItem[] = useMemo(
    () => experiences.map((e) => ({ src: e.mainImage || "https://res.cloudinary.com/cubiglnr/image/upload/v1796437994/bijou-caffe/site-media/signature-poster.jpg", alt: e.title, title: e.title })),
    [experiences]
  );

  const panelMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 }, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } };

  const activeKind = activeExp ? normalizeKind(activeExp) : "other";
  const activeProducts = activeExp?.associatedProducts?.length
    ? activeExp.associatedProducts
    : activeKind === "signature"
      ? signatureProducts
      : [];

  const activeEvent = activeExp?.event;

  useEffect(() => {
    if (typeof window === "undefined" || experiences.length === 0) return;
    const syncFromHash = () => {
      if (window.location.hash !== "#games-night") return;
      const idx = experiences.findIndex((e) => normalizeKind(e) === "game");
      if (idx >= 0) setActiveExperience(idx);
      window.setTimeout(() => {
        document.getElementById("games-night")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [experiences]);

  return (
    <div className="bg-[#0a0a0a] text-white">
      {/* HERO */}
      <section className="relative min-h-[88vh] overflow-hidden">
        <div className="absolute inset-0">
          <video autoPlay muted loop playsInline preload="metadata" poster={signatureProducts[0]?.images?.[0] || "https://res.cloudinary.com/cubiglnr/image/upload/v1796437994/bijou-caffe/site-media/signature-poster.jpg"} className="absolute inset-0 h-full w-full object-cover">
            <source src="https://res.cloudinary.com/cubiglnr/video/upload/v1796437991/bijou-caffe/site-media/signature-hero.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-black/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/20 to-black/40" />
        </div>
        <div className="relative container-bijou flex min-h-[88vh] flex-col justify-end pb-16 pt-32 sm:pb-20">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-accent">The Signature Collection</p>
            <h1 className="mt-5 max-w-5xl font-display text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.86] tracking-[0.01em] text-white">
              THE BIJOU
              <br />
              <span className="font-accent italic tracking-[-0.02em] text-white/90">Experience.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/72 sm:text-lg">More than just food. It&apos;s an experience.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#signature-experiences" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white">
                Explore Experiences <ArrowRight size={16} />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* INTERACTIVE EXPERIENCE GALLERY - TOP */}
      <section id="signature-experiences" className="border-b border-white/10 py-16 sm:py-20 lg:py-24" style={{ overflowX: "clip", overflowY: "hidden" }}>
        <div className="container-bijou">
          <Reveal>
            <div className="max-w-3xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Choose your experience</p>
              <h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.92] tracking-[0.01em]">
                Three ways to enjoy <span className="font-accent italic text-accent">Bijou.</span>
              </h2>
            </div>
          </Reveal>

          {(experiencesQuery.isLoading && experiences.length === 0) ? (
            <div className="mt-12 rounded-[2rem] border border-white/10 bg-white/[0.03] p-10 text-white/60">Loading experiences...</div>
          ) : experiences.length === 0 ? (
            <div className="mt-12 rounded-[2rem] border border-white/10 bg-white/[0.03] p-10 text-white/60">Experiences will appear here once published in the admin dashboard.</div>
          ) : (
            <div className="mt-10 grid items-start gap-8 lg:mt-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 xl:gap-14">
              <Reveal>
                <div className="min-w-0">
                  <FanGallery
                    items={galleryItems}
                    cardWidth={200}
                    aspectRatio={0.8}
                    spacing={0.69}
                    curve={0.14}
                    tilt={14.5}
                    lift={42}
                    spread={0.2}
                    stackFrom="left"
                    speed={reduceMotion ? 0.01 : 0.7}
                    stagger={reduceMotion ? 0 : 0.09}
                    bounce={reduceMotion ? 0 : 0.35}
                    hoverSpeed={reduceMotion ? 0.01 : 0.28}
                    radius={18}
                    entrance="stack"
                    trigger="scroll"
                    viewportStart={75}
                    once={true}
                    showTitle={false}
                    activeIndex={safeActive}
                    onSelect={setActiveExperience}
                  />
                  <div className="mt-6 flex items-center justify-center gap-3 lg:justify-start">
                    {experiences.map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveExperience(i)}
                        aria-label={`Show ${item.title}`}
                        aria-current={i === safeActive ? "true" : undefined}
                        className={`h-2.5 rounded-full transition-all duration-300 ${i === safeActive ? "w-8 bg-accent" : "w-2.5 bg-white/25 hover:bg-white/45"}`}
                      />
                    ))}
                  </div>
                </div>
              </Reveal>

              <div className="min-h-[320px] lg:min-h-[420px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={activeExp?.id ?? safeActive} {...panelMotion} className="h-full">
                    <div id={activeKind === "game" ? "games-night" : undefined} className="scroll-mt-28 rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-6 sm:p-7">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent/90">
                        {activeEvent?.recurringDay != null ? eventDayLabel(activeEvent.recurringDay) : activeKind === "signature" ? "Signature Dining" : activeKind === "game" ? "Bijou Signature Moments" : activeExp?.title}
                      </p>
                      <h3 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95] tracking-[0.01em] text-white">{activeExp?.title}</h3>
                      <p className="mt-4 max-w-xl text-[14px] leading-7 text-white/68 sm:text-[15px]">{activeExp?.detailedDescription || activeExp?.description}</p>

                      {activeKind === "game" && (
                        <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                          <video
                            autoPlay
                            muted
                            loop
                            playsInline
                            controls
                            preload="metadata"
                            poster={activeExp?.mainImage || "https://res.cloudinary.com/cubiglnr/image/upload/v1796437978/bijou-caffe/site-media/gamenight.jpg"}
                            className="aspect-video w-full object-cover"
                          >
                            <source src="https://res.cloudinary.com/cubiglnr/video/upload/v1796437976/bijou-caffe/site-media/game-night.mp4" type="video/mp4" />
                          </video>
                        </div>
                      )}

                      {(activeEvent?.startTime || activeEvent?.endTime) && (
                        <div className="mt-4 flex flex-wrap gap-4 text-sm text-white/60">
                          <span className="inline-flex items-center gap-2"><Clock3 size={15} className="text-accent" /> {activeEvent.startTime || ""}{activeEvent.startTime && activeEvent.endTime ? " - " : ""}{activeEvent.endTime || ""}</span>
                          {activeEvent.recurringDay != null && <span className="inline-flex items-center gap-2"><CalendarDays size={15} className="text-accent" /> {eventDayLabel(activeEvent.recurringDay)}</span>}
                        </div>
                      )}

                      {activeProducts.length > 0 ? (
                        <div className="mt-6 space-y-2.5">
                          {activeProducts.slice(0, 4).map((product) => <CompactMenuItem key={product.id} product={product} />)}
                        </div>
                      ) : activeKind === "signature" && productsLoading ? (
                        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-white/55">Loading signature dishes...</div>
                      ) : activeKind === "signature" ? (
                        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-white/55">Signature dishes will appear here once marked in the admin dashboard.</div>
                      ) : null}

                      {activeKind !== "game" && (
                        <Link href={resolveCta(activeExp!)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-brand-black">
                          {activeExp?.ctaLabel || "Explore"} <ArrowRight size={15} />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SPECIAL OFFERS */}
      <section className="border-t border-white/10 py-20 sm:py-28">
        <div className="container-bijou">
          <Reveal>
            <div className="max-w-3xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Special Offers & Seasonal</p>
              <h2 className="mt-4 font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.92] tracking-[0.01em]">Limited moments, <span className="font-accent italic text-accent">worth catching.</span></h2>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {promoEvents.length === 0 ? (
              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-6 text-sm text-white/60">No active promotions right now. Check back for seasonal specials.</div>
            ) : promoEvents.map((event) => (
              <Reveal key={event.id}>
                <article className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-6">
                  <div className="flex items-center gap-2 text-accent"><Sparkles size={16} /><span className="text-[10px] font-semibold uppercase tracking-[0.22em]">Active offer</span></div>
                  <h3 className="mt-4 font-display text-3xl text-white">{event.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-white/65">{event.description}</p>
                  {event.promotion?.enabled && (
                    <p className="mt-4 text-sm font-semibold text-white">
                      {event.promotion.discountType === "PERCENT" ? `${event.promotion.discountValue}% off` : `${formatGhs(event.promotion.discountValue)} off`}
                    </p>
                  )}
                  <Link href={event.ctaHref || "/menu"} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-white">
                    {event.ctaLabel || "View offer"} <ArrowRight size={14} />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
