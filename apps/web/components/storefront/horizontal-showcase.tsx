"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Product } from "@bijou/shared";
import { images, productImage } from "@/lib/images";

export function HorizontalShowcase({ products }: { products: Product[] }) {
  const signature = useMemo(
    () =>
      [...products]
        .filter((p) => p.signature)
        .sort((a, b) => (a.signatureOrder ?? 0) - (b.signatureOrder ?? 0) || a.name.localeCompare(b.name)),
    [products],
  );

  const slides = signature.length > 0 ? signature : [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [index, slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 4200);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const current = slides[index];
  const hasSlides = slides.length > 0;

  function go(dir: 1 | -1) {
    if (slides.length < 2) return;
    setIndex((i) => (i + dir + slides.length) % slides.length);
  }

  return (
    <section id="experience" className="bg-brand-black py-14 text-white sm:py-20">
      <div className="container-bijou">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Our Signatures</p>
            <h2 className="mt-3 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.9] tracking-[0.01em]">
              Signature <span className="font-accent italic text-accent">Flavours.</span>
            </h2>
          </div>
          <Link href="/menu#signature" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-brand-black">
            Explore Signature Menu <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="mt-10">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#111]">
            <div className="relative min-h-[360px] sm:min-h-[430px] lg:min-h-[500px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current?.id ?? "signature-fallback"}
                  initial={{ opacity: 0.35, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.35, scale: 0.995 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <Image
                    src={current ? productImage(current) : "/media/signature_poster.jpg"}
                    alt={current?.name || "Bijou signature food"}
                    fill
                    sizes="(max-width: 1024px) 100vw, 1200px"
                    className="object-cover"
                    priority={false}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-black/85 via-brand-black/25 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-brand-black/45 via-transparent to-transparent" />
                </motion.div>
              </AnimatePresence>

              <div className="relative z-10 flex min-h-[360px] flex-col justify-end p-6 pb-14 sm:min-h-[430px] sm:p-8 sm:pb-8 lg:min-h-[500px] lg:p-10">
                <div className="max-w-2xl">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-accent">Signature</p>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={(current?.id ?? "fallback") + "-copy"}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <h3 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.9] tracking-[0.01em] text-white">
                        {current?.name || "Discover our signature flavours"}
                      </h3>
                      {current?.description && (
                        <p className="mt-4 max-w-lg line-clamp-2 text-sm leading-7 text-white/72 sm:text-base">
                          {current.description}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <Link
                      href={current ? `/menu/${current.slug}` : "/menu#signature"}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white"
                    >
                      View dish <ArrowUpRight size={15} />
                    </Link>
                    {slides.length > 1 && (
                      <p className="text-[11px] font-medium tracking-[0.14em] text-white/55">
                        {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {slides.length > 1 && (
                <>
                  <div className="absolute bottom-6 right-6 z-20 hidden items-center gap-2 sm:flex">
                    <button type="button" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-brand-black/20 text-white backdrop-blur transition hover:bg-white hover:text-brand-black" aria-label="Previous signature dish">
                      <ArrowLeft size={16} />
                    </button>
                    <button type="button" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-brand-black/20 text-white backdrop-blur transition hover:bg-white hover:text-brand-black" aria-label="Next signature dish">
                      <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="absolute bottom-5 left-6 z-20 flex items-center gap-1.5 sm:left-8 lg:left-10">
                    {slides.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Go to signature dish ${i + 1}`}
                        className={`h-1.5 rounded-full transition-all ${i === index ? "w-7 bg-accent" : "w-1.5 bg-white/45 hover:bg-white/70"}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
