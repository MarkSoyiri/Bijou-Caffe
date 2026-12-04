"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Clock, Plus } from "lucide-react";
import type { Product } from "@bijou/shared";
import { fetchMenu, fetchPublicEvents, type PublicEvent } from "@/lib/menu";
import { categoryImage, images, productImage } from "@/lib/images";
import { formatGhs } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useToast } from "@/components/ui/toast";
import { Reveal } from "./reveal";
import { Marquee } from "./marquee";
import { HeroBackgroundVideo } from "./hero-background-video";
import { HorizontalShowcase } from "./horizontal-showcase";
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";

function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUiStore((s) => s.openCart);
  const { push } = useToast();
  return (product: Product) => {
    if (product.availability !== "AVAILABLE") return;
    if (product.customizationGroups.length > 0) {
      window.location.href = `/menu/${product.slug}`;
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? null,
      unitPricePesewas: product.pricePesewas,
      quantity: 1,
      selections: [],
      specialInstructions: "",
    });
    push(`${product.name} added to your bag`, "success");
    openCart();
  };
}

function HomeProductCard({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const unavailable = product.availability !== "AVAILABLE";
  return (
    <article className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-brand-offwhite sm:aspect-[4/3.1]">
        <Link href={`/menu/${product.slug}`} className="absolute inset-0 z-10" aria-label={`View ${product.name}`}>
          <Image src={productImage(product)} alt={product.name} fill sizes="(max-width: 640px) 72vw, (max-width: 1024px) 34vw, 24vw" className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.04]" />
        </Link>
        {unavailable && <span className="absolute left-3 top-3 z-10 rounded-full bg-brand-black/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white">Unavailable</span>}
      </div>
      <div className="flex flex-1 flex-col pt-2.5">
        <Link href={`/menu/${product.slug}`} className="line-clamp-2 font-display text-[1.25rem] leading-[0.95] tracking-[0.01em] text-brand-black transition hover:text-accent sm:text-[1.4rem]">{product.name}</Link>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <p className="text-sm font-semibold text-brand-black">{formatGhs(product.pricePesewas)}</p>
          <button type="button" onClick={() => addToCart(product)} disabled={unavailable} aria-label={product.customizationGroups.length > 0 ? `Customise ${product.name}` : `Add ${product.name} to bag`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-black text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40">
            <Plus size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function TacosTuesdayFeature({ event }: { event: PublicEvent }) {
  return (
    <section className="overflow-clip bg-brand-black text-white">
      <div className="container-bijou py-16 sm:py-20 lg:py-24">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <Reveal>
            <div className="relative min-h-[440px] overflow-hidden rounded-[2rem] sm:min-h-[560px] lg:min-h-[700px]">
              {event.image ? (
                <Image src={event.image} alt={event.title} fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover transition-transform duration-[1.2s] ease-editorial hover:scale-[1.03]" />
              ) : (
                <div className="absolute inset-0 bg-white/10" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-brand-black/35 via-transparent to-transparent" />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="max-w-xl lg:py-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Weekly experience</p>
              <h2 className="mt-4 font-display text-[clamp(3.2rem,8vw,6.5rem)] leading-[0.86] tracking-[0.01em] text-white">
                TACOS
                <br />
                <span className="font-accent italic text-accent">Tuesday</span>
              </h2>
              <p className="mt-6 max-w-md text-[15px] leading-7 text-white/72 sm:text-base">
                {event.description || "Make Tuesdays more exciting with delicious tacos, great flavours and good company at Bijou Caffe."}
              </p>
              {event.startTime && (
                <p className="mt-4 inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-white/55">
                  <Clock size={14} className="text-accent" /> {event.startTime}{event.endTime ? ` - ${event.endTime}` : ""}
                </p>
              )}
              <div className="mt-8">
                <Link
                  href={event.ctaHref || "/menu?category=tacos-wraps"}
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white hover:text-brand-black"
                >
                  {event.ctaLabel || "Explore Tacos"} <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function GamesNightFeature({ event }: { event: PublicEvent }) {
  const dayLabel = event.recurringDay !== null ? DAY_NAMES[event.recurringDay] : null;
  return (
    <section className="overflow-clip bg-[#F5F1EA] text-brand-black">
      <div className="container-bijou py-16 sm:py-20 lg:py-24">
        <div className="grid items-center gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <Reveal className="order-2 lg:order-1">
            <div className="max-w-xl lg:py-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-espresso/60">After dark at Bijou</p>
              <h2 className="mt-4 font-display text-[clamp(3.2rem,8vw,6.5rem)] leading-[0.86] tracking-[0.01em] text-brand-black">
                GAMES
                <br />
                <span className="font-accent italic text-accent">Night</span>
              </h2>
              <p className="mt-6 max-w-md text-[15px] leading-7 text-muted sm:text-base">
                {event.description || "Good food, great company and exciting games. Bring your friends and make it a night to remember at Bijou Caffe."}
              </p>
              {(dayLabel || event.startTime) && (
                <p className="mt-4 inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-espresso/55">
                  <Clock size={14} className="text-accent" />
                  {dayLabel ? `${dayLabel}${event.startTime ? ` ? ${event.startTime}` : ""}` : event.startTime}
                  {event.endTime ? ` - ${event.endTime}` : ""}
                </p>
              )}
              <div className="mt-8">
                <Link
                  href={event.ctaHref || "/signature#games-night"}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-black px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-accent"
                >
                  {event.ctaLabel || "Discover Games Night"} <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="order-1 lg:order-2">
            <div className="relative min-h-[340px] overflow-hidden rounded-[2rem] sm:min-h-[440px] lg:min-h-[560px]">
              {event.image ? (
                <Image src={event.image} alt={event.title} fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover transition-transform duration-[1.2s] ease-editorial hover:scale-[1.03]" />
              ) : (
                <div className="absolute inset-0 bg-brand-black/10" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-brand-black/20 via-transparent to-transparent" />
              {dayLabel && (
                <div className="absolute left-5 top-5 rounded-full bg-white/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-black backdrop-blur">
                  {dayLabel}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const menuQuery = useQuery({ queryKey: ["menu"], queryFn: fetchMenu });
  const eventsQuery = useQuery({ queryKey: ["public-events"], queryFn: fetchPublicEvents });
  const products = menuQuery.data?.products ?? [];
  const events = (eventsQuery.data?.events ?? []).filter((e) => e.showOnHomepage);
  const tacosEvent = events.find((e) => e.slug === "tacos-tuesday");
  const gamesEvent = events.find((e) => e.slug === "games-night");
  const visibleProducts = useMemo(() => {
    const picks = products.filter((p) => p.popular || p.featured);
    return (picks.length > 0 ? picks : products).slice(0, 4);
  }, [products]);

  return (
    <div className="overflow-x-clip bg-white text-brand-black">
      {/* HERO */}
      <section className="relative -mt-[72px] overflow-clip bg-brand-black pt-[72px] text-white sm:-mt-20 sm:pt-20">
        <HeroBackgroundVideo />
        <div className="container-bijou relative pb-20 pt-14 sm:pb-24 sm:pt-20 lg:pb-28 lg:pt-24">
          <div className="max-w-4xl">
            <Reveal>
              <h1 className="max-w-[11ch] font-display text-[clamp(4.8rem,12vw,10.5rem)] leading-[0.84] tracking-[0.01em] text-white">
                REAL FOOD.
                <br />
                <span className="font-accent italic tracking-[-0.03em] text-accent">Real crave.</span>
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-7 text-white/75 sm:text-base sm:leading-8">
                Fried rice, jollof, tacos, loaded fries, sweet potato chips, and refreshing drinks.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/menu" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white">
                  Order Now <ArrowUpRight size={16} />
                </Link>
                <Link href="/menu" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white hover:text-brand-black">
                  Explore Menu <ArrowRight size={16} />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Marquee />

      <HorizontalShowcase products={products} />

      {/* MENU BROWSE */}
      <section id="signature" className="section-y bg-brand-offwhite">
        <div className="container-bijou">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow"> The menu</p>
              <h2 className="mt-3 font-display text-[clamp(2.8rem,6vw,5.5rem)] leading-[0.9] tracking-[0.01em] text-brand-black">
                Browse & <span className="font-accent italic accent-word">order.</span>
              </h2>
            </div>
            <Link href="/menu" className="inline-flex items-center gap-2 rounded-full border border-brand-black/15 px-5 py-3 text-sm font-semibold text-brand-black transition hover:bg-brand-black hover:text-white">
              Full menu <ArrowRight size={15} />
            </Link>
          </div>


          {menuQuery.isLoading && <div className="mt-8"><LoadingState message="Loading..." /></div>}
          {menuQuery.error && <div className="mt-8"><ErrorState message="Could not load menu." /></div>}

          {!menuQuery.isLoading && !menuQuery.error && (
            <div className="-mx-4 mt-8 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-0 sm:px-0 lg:gap-6">
              {visibleProducts.map((product) => (
                <div key={product.id} className="min-w-[72vw] snap-start sm:min-w-[280px] lg:min-w-[300px] xl:min-w-[320px]">
                  <HomeProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {tacosEvent && <TacosTuesdayFeature event={tacosEvent} />}
      {gamesEvent && <GamesNightFeature event={gamesEvent} />}

      {/* CTA */}
      <section className="relative overflow-clip bg-white py-20 sm:py-24">
        <div className="container-bijou">
          <div className="grid items-center gap-8 rounded-[2rem] border border-brand-black/10 bg-brand-offwhite p-4 sm:p-6 lg:grid-cols-[1fr_1fr] lg:p-8">
            <Reveal>
              <div className="relative min-h-[280px] overflow-hidden rounded-[1.5rem] sm:min-h-[360px]">
                <Image src={images.platter} alt="BIJOU food" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="px-2 py-4 sm:px-4 lg:px-8">
                <p className="eyebrow"> Ready when you are</p>
                <h2 className="mt-4 font-display text-[clamp(3rem,6vw,5.5rem)] leading-[0.88] tracking-[0.01em] text-brand-black">
                  Your next meal,<br /><span className="font-accent italic accent-word">one tap away.</span>
                </h2>
                <p className="mt-5 max-w-md text-[15px] leading-7 text-muted">Delivery or pickup in Kumasi.</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/menu" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-black px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-accent">Order Now <ArrowUpRight size={16} /></Link>
                  <Link href="/account" className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-black/15 px-7 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-brand-black hover:text-white">My account</Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
