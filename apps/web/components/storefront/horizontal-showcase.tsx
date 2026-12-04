"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import type { Product } from "@bijou/shared";
import { formatGhs } from "@/lib/format";
import { images, productImage } from "@/lib/images";

gsap.registerPlugin(ScrollTrigger);

type ShowcasePanel = {
  id: string;
  kicker: string;
  title: string;
  description: string;
  image: string;
  href: string;
  cta: string;
  price?: string;
  category?: string;
};

const defaults: ShowcasePanel[] = [
  {
    id: "bijou-jollof",
    kicker: "01 / Main Plates",
    title: "Bijou Jollof Rice",
    description: "Smoky, rich, and satisfying.",
    image: images.jollof,
    href: "/menu?category=main-plates",
    cta: "Explore main plates",
    category: "Main Plates",
  },
  {
    id: "bijou-fried-rice",
    kicker: "02 / Main Plates",
    title: "Bijou Fried Rice",
    description: "Wok-fired and aromatic.",
    image: images.friedRice,
    href: "/menu?category=main-plates",
    cta: "Explore main plates",
    category: "Main Plates",
  },
  {
    id: "french-taco-meal",
    kicker: "03 / Quick Plates",
    title: "French Taco Meal",
    description: "Toasted, cheesy, and loaded with flavour.",
    image: images.tacos,
    href: "/menu?category=quick-plates",
    cta: "Explore quick plates",
    category: "Quick Plates",
  },
  {
    id: "loaded-fries",
    kicker: "04 / Quick Plates",
    title: "Loaded Fries",
    description: "Crispy fries with bold toppings.",
    image: images.platter,
    href: "/menu?category=quick-plates",
    cta: "Explore quick plates",
    category: "Quick Plates",
  },
  {
    id: "sweet-potato-chips-with-wings",
    kicker: "05 / Main Plates",
    title: "Sweet Potato Chips with Wings",
    description: "Crispy, sweet, and satisfying.",
    image: images.chicken,
    href: "/menu?category=main-plates",
    cta: "Explore main plates",
    category: "Main Plates",
  },
  {
    id: "drinks",
    kicker: "06 / Drinks",
    title: "Refreshing Drinks",
    description: "Chilled drinks to pair with your meal.",
    image: images.drink,
    href: "/menu?category=drinks",
    cta: "Explore drinks",
    category: "Drinks",
  },
];

function buildPanels(products: Product[]): ShowcasePanel[] {
  const signatureProducts = products
    .filter((p) => p.signature)
    .sort((a, b) => (a.signatureOrder ?? 0) - (b.signatureOrder ?? 0) || a.name.localeCompare(b.name));

  if (signatureProducts.length > 0) {
    return signatureProducts.map((product, index) => ({
      id: product.id,
      kicker: `0${index + 1} / Signature`,
      title: product.name,
      description: product.description || "",
      image: productImage(product),
      href: `/menu/${product.slug}`,
      cta: "View dish",
      price: formatGhs(product.pricePesewas),
      category: product.category?.name ?? "Signature",
    }));
  }

  // Fallback: keep only Bijou signature defaults if no signature products loaded yet.
  return defaults.filter((d) => ["bijou-jollof", "bijou-fried-rice"].includes(d.id));
}

export function HorizontalShowcase({ products }: { products: Product[] }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const panels = buildPanels(products);

  useLayoutEffect(() => {
    if (!root.current || !track.current) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const totalScroll = track.current!.scrollWidth - window.innerWidth;
        const tween = gsap.to(track.current, {
          x: () => -Math.max(0, totalScroll),
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: () => `+=${Math.max(0, track.current!.scrollWidth - window.innerWidth)}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        gsap.utils.toArray<HTMLElement>(".showcase-panel").forEach((panel) => {
          const img = panel.querySelector(".showcase-img");
          const text = panel.querySelector(".showcase-text");
          if (img) {
            gsap.fromTo(
              img,
              { scale: 1.08, xPercent: 6 },
              {
                scale: 1,
                xPercent: -4,
                ease: "none",
                scrollTrigger: { trigger: panel, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
              },
            );
          }
          if (text) {
            gsap.fromTo(
              text,
              { y: 40, opacity: 0.45 },
              {
                y: 0,
                opacity: 1,
                ease: "none",
                scrollTrigger: { trigger: panel, containerAnimation: tween, start: "left 85%", end: "left 35%", scrub: true },
              },
            );
          }
        });

        return () => {};
      });

      mm.add("(max-width: 767px), (prefers-reduced-motion: reduce)", () => {
        gsap.utils.toArray<HTMLElement>(".showcase-panel").forEach((panel) => {
          if (prefersReduced) return;
          gsap.fromTo(
            panel,
            { opacity: 0.7, y: 24 },
            { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", scrollTrigger: { trigger: panel, start: "top 85%" } },
          );
        });
      });
    }, root);

    return () => ctx.revert();
  }, [panels.length]);

  return (
    <section ref={root} id="experience" className="relative overflow-clip bg-brand-black text-white">
      <div className="border-b border-white/10 px-4 py-5 sm:px-6 lg:px-10 md:absolute md:inset-x-0 md:top-0 md:z-20 md:bg-brand-black/70 md:backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-white/50"> The BIJOU experience</p>
            <h2 className="mt-2 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.9] tracking-[0.01em]">
              Explore our <span className="font-accent italic text-accent">signature.</span>
            </h2>
          </div>
        </div>
      </div>

      <div className="md:h-screen md:pt-24">
        <div
          ref={track}
          className="flex flex-col gap-4 px-4 pb-8 pt-4 sm:px-6 md:h-full md:flex-row md:gap-0 md:px-0 md:pb-0 md:pt-0"
        >
          {panels.map((panel) => (
            <article
              key={panel.id}
              className="showcase-panel relative min-h-[50vh] overflow-hidden rounded-[2rem] border border-white/10 bg-[#111] md:h-full md:min-h-0 md:w-[86vw] md:shrink-0 md:rounded-none md:border-y-0 md:border-l-0 md:border-r md:border-white/10 lg:w-[78vw]"
            >
              <div className="absolute inset-0">
                <Image
                  src={panel.image}
                  alt={panel.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 80vw"
                  className="showcase-img object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-brand-black/80 via-brand-black/35 to-brand-black/10 md:from-brand-black/75 md:via-brand-black/30 md:to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-black/75 via-transparent to-brand-black/20" />
              </div>

              <div className="showcase-text relative z-10 flex h-full min-h-[50vh] flex-col justify-end p-6 sm:p-8 md:min-h-0 md:max-w-3xl md:p-12 lg:p-16">
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-accent">{panel.kicker}</p>
                <h3 className="mt-4 max-w-4xl font-display text-[clamp(3.5rem,8vw,8rem)] leading-[0.86] tracking-[0.01em] text-white">
                  {panel.title}
                </h3>
                {panel.description && <p className="mt-5 max-w-md text-sm leading-7 text-white/70 sm:text-base">{panel.description}</p>}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {panel.price && (
                    <span className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
                      {panel.price}
                    </span>
                  )}
                </div>
                <div className="mt-8">
                  <Link
                    href={panel.href}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white"
                  >
                    {panel.cta} <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
