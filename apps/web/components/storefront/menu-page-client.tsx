"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import type { Product } from "@bijou/shared";
import { fetchCategories, fetchProducts } from "@/lib/menu";
import { markMenuEntered } from "@/lib/visitor-preference";
import { productImage } from "@/lib/images";
import { formatGhs } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useToast } from "@/components/ui/toast";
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
    push(`${product.name} added to cart`, "success");
    openCart();
  };
}

function FeaturedCarousel({ products }: { products: Product[] }) {
  const [index, setIndex] = useState(0);
  const addToCart = useAddToCart();
  const slides = products.slice(0, 5);

  useEffect(() => {
    if (slides.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [index, slides.length]);

  if (slides.length === 0) return null;
  const product = slides[index];
  const unavailable = product.availability !== "AVAILABLE";

  return (
    <section className="pt-4 sm:pt-5">
      <div className="relative overflow-hidden rounded-3xl bg-[#F7F7F5]">
        <div className="relative min-h-[180px] sm:min-h-[230px] lg:min-h-[270px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={product.id}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.4 }}
              transition={{ duration: 0.35 }}
              className="absolute inset-0"
            >
              <Image
                src={productImage(product)}
                alt={product.name}
                fill
                priority={index === 0}
                sizes="(max-width: 1024px) 100vw, 1200px"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-black/5" />
          <div className="relative z-10 flex min-h-[180px] flex-col justify-end p-5 sm:min-h-[230px] sm:p-7 lg:min-h-[270px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">Featured</p>
            <h2 className="mt-2 max-w-xl text-[1.6rem] font-semibold leading-[0.95] tracking-[-0.02em] text-white sm:text-[2.25rem]">
              {product.name}
            </h2>
            <p className="mt-2 text-[14px] font-medium text-white/90">{formatGhs(product.pricePesewas)}</p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => addToCart(product)}
                disabled={unavailable}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#111111] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {unavailable ? "Unavailable" : product.customizationGroups.length > 0 ? "Choose options" : "Add to cart"}
                <ArrowRight size={14} />
              </button>
              <Link href={`/menu/${product.slug}`} className="text-[13px] font-medium text-white underline underline-offset-4">
                View
              </Link>
            </div>
          </div>

          {slides.length > 1 && (
            <>
              <div className="absolute right-4 top-4 z-10 hidden items-center gap-2 sm:flex">
                <button type="button" onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111111] transition hover:bg-white" aria-label="Previous slide">
                  <ChevronLeft size={16} />
                </button>
                <button type="button" onClick={() => setIndex((i) => (i + 1) % slides.length)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111111] transition hover:bg-white" aria-label="Next slide">
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5">
                {slides.map((s, i) => (
                  <button key={s.id} type="button" onClick={() => setIndex(i)} aria-label={`Go to slide ${i + 1}`} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-[#7ACD5D]" : "w-1.5 bg-white/60"}`} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function MenuProductRow({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const unavailable = product.availability !== "AVAILABLE";
  const image = productImage(product);
  const hasOptions = product.customizationGroups.length > 0;

  return (
    <article className="relative flex items-center gap-4 border-b border-black/[0.07] py-4 last:border-b-0 sm:hidden">
      <Link href={`/menu/${product.slug}`} className="absolute inset-0 z-[1]" aria-label={`View ${product.name}`}></Link>
      <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[#F7F7F5]">
        <Image src={image} alt={product.name} fill sizes="92px" className="object-cover" />
        {unavailable ? <span className="absolute inset-0 bg-white/55" /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="block text-[15px] font-semibold leading-5 text-[#111111]">
          {product.name}
        </p>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[#111111]/55">{product.description}</p>
        ) : null}
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[14px] font-semibold text-[#111111]">{formatGhs(product.pricePesewas)}</p>
          <button
            type="button"
            onClick={() => addToCart(product)}
            disabled={unavailable}
            aria-label={hasOptions ? `Select options for ${product.name}` : `Add ${product.name} to cart`}
            className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#111111] transition hover:border-[#7ACD5D] hover:text-[#5E9E45] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

function MenuProductCard({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const unavailable = product.availability !== "AVAILABLE";
  const image = productImage(product);
  const hasOptions = product.customizationGroups.length > 0;

  return (
    <article className="group relative hidden sm:block">
      <Link href={`/menu/${product.slug}`} className="absolute inset-0 z-[1]" aria-label={`View ${product.name}`}></Link>
      <div className="relative block aspect-[4/3.8] overflow-hidden rounded-2xl bg-[#F7F7F5]">
        <Image src={image} alt={product.name} fill sizes="(max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.02]" />
        {unavailable ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#111111]/70">
            Unavailable
          </span>
        ) : null}
      </div>
      <div className="pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="block text-[15px] font-semibold leading-5 text-[#111111] transition group-hover:text-[#5E9E45]">
              {product.name}
            </p>
            {product.description ? (
              <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-[#111111]/55">{product.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            disabled={unavailable}
            aria-label={hasOptions ? `Select options for ${product.name}` : `Add ${product.name} to cart`}
            className="relative z-10 mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#111111] transition hover:border-[#7ACD5D] hover:text-[#5E9E45] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
        <p className="mt-2 text-[14px] font-medium text-[#111111]">{formatGhs(product.pricePesewas)}</p>
      </div>
    </article>
  );
}

export function MenuPageClient() {
  const router = useRouter();
  const sp = useSearchParams();

  useEffect(() => {
    markMenuEntered();
  }, []);

  const initialCategory = sp.get("category") || "";
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const categoriesQuery = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const productsQuery = useQuery({
    queryKey: ["products", { category, search: debounced }],
    queryFn: () => fetchProducts({ category: category || undefined, search: debounced || undefined, limit: 24 }),
  });

  const categories = categoriesQuery.data?.categories ?? [];
  const rawProducts = productsQuery.data?.items ?? [];
  const products = [...rawProducts].sort((a, b) => {
    const ad = a.category?.slug === "drinks" ? 1 : 0;
    const bd = b.category?.slug === "drinks" ? 1 : 0;
    return ad - bd;
  });
  const activeCategory = categories.find((item) => item.slug === category);

  const featured = useMemo(() => {
    const picks = products.filter((p) => p.featured || p.popular);
    return (picks.length > 0 ? picks : products).slice(0, 5);
  }, [products]);

  function onCategory(next: string) {
    setCategory(next);
    const params = new URLSearchParams(sp.toString());
    if (next) params.set("category", next);
    else params.delete("category");
    router.replace(`/menu${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false });
  }

  function clearFilters() {
    setSearch("");
    setDebounced("");
    onCategory("");
    setSearchOpen(false);
  }

  const hasFilters = Boolean(debounced || category);

  const grouped = useMemo(() => {
    if (hasFilters) return [];
    const map = new Map<string, { id: string; name: string; slug: string; products: Product[] }>();
    for (const p of products) {
      const slug = p.category?.slug || "other";
      const name = p.category?.name || "Other";
      const id = p.category?.id || slug;
      if (!map.has(slug)) map.set(slug, { id, name, slug, products: [] });
      map.get(slug)!.products.push(p);
    }
    const ordered: { id: string; name: string; slug: string; products: Product[] }[] = [];
    for (const c of categories) {
      const g = map.get(c.slug);
      if (g && g.products.length > 0) ordered.push(g);
    }
    for (const [slug, g] of map) {
      if (!ordered.find((o) => o.slug === slug) && g.products.length > 0) ordered.push(g);
    }
    return ordered;
  }, [products, categories, hasFilters]);

  return (
    <div className="bg-white pb-[calc(88px+env(safe-area-inset-bottom,0px))]">
      <div className="sticky top-[calc(6rem+env(safe-area-inset-top,0px))] z-30 border-b border-black/[0.06] bg-white/96 backdrop-blur supports-[backdrop-filter]:bg-white/[0.92] sm:top-[calc(7rem+env(safe-area-inset-top,0px))]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111111] sm:text-[26px]">Menu</h1>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
                searchOpen || debounced ? "border-[#7ACD5D] bg-[#7ACD5D]/[0.08] text-[#111111]" : "border-black/10 bg-white text-[#111111]/70 hover:text-[#111111]"
              }`}
              aria-label={searchOpen ? "Close search" : "Search menu"}
              aria-expanded={searchOpen}
            >
              {searchOpen ? <X size={18} /> : <Search size={18} />}
            </button>
          </div>

          {searchOpen && (
            <div className="pb-3">
              <label className="relative block">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111]/35" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search food..."
                  className="h-11 w-full rounded-full border border-black/10 bg-[#FAFAF8] pl-10 pr-10 text-[14px] text-[#111111] outline-none transition placeholder:text-[#111111]/35 focus:border-[#7ACD5D] focus:bg-white"
                  aria-label="Search the menu"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => { setSearch(""); setDebounced(""); }}
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#111111]/40 hover:bg-black/[0.04] hover:text-[#111111]"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>
            </div>
          )}

          <div className="-mx-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-0 sm:px-0">
            <div className="flex min-w-max items-center gap-5 sm:gap-6">
              <button
                type="button"
                onClick={() => onCategory("")}
                className={`whitespace-nowrap border-b-2 pb-2 text-[14px] font-medium transition ${
                  category === "" ? "border-[#7ACD5D] text-[#111111]" : "border-transparent text-[#111111]/55 hover:text-[#111111]"
                }`}
              >
                All
              </button>
              {categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCategory(item.slug)}
                  className={`whitespace-nowrap border-b-2 pb-2 text-[14px] font-medium transition ${
                    category === item.slug ? "border-[#7ACD5D] text-[#111111]" : "border-transparent text-[#111111]/55 hover:text-[#111111]"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {!hasFilters && <FeaturedCarousel products={featured} />}

        {(categoriesQuery.isLoading || productsQuery.isLoading) && (
          <div className="py-12"><LoadingState message="Loading menu..." /></div>
        )}

        {productsQuery.error && (
          <div className="py-12">
            <ErrorState message="We couldn't load the menu. Please try again." onRetry={() => productsQuery.refetch()} />
          </div>
        )}

        {!productsQuery.isLoading && !productsQuery.error && products.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-[18px] font-semibold text-[#111111]">No items found</p>
            <p className="mt-2 text-[14px] text-[#111111]/55">Try a different search or category.</p>
            <button type="button" onClick={clearFilters} className="mt-5 text-[14px] font-semibold text-[#5E9E45] underline underline-offset-4">
              Clear search
            </button>
          </div>
        )}

        {!productsQuery.isLoading && !productsQuery.error && products.length > 0 && (
          <>
            {hasFilters ? (
              <section className="pt-8 sm:pt-10">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111]/40">
                      {activeCategory ? activeCategory.name : "Results"}
                    </p>
                    <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-[#111111] sm:text-[28px]">
                      {activeCategory ? activeCategory.name : `Results${debounced ? ` for "${debounced}"` : ""}`}
                    </h2>
                  </div>
                  <button type="button" onClick={clearFilters} className="shrink-0 text-[13px] font-medium text-[#111111]/55 underline underline-offset-4 hover:text-[#111111]">
                    Clear
                  </button>
                </div>
                <div className="mt-4 sm:hidden">
                  {products.map((product) => <MenuProductRow key={product.id} product={product} />)}
                </div>
                <div className="mt-5 hidden gap-x-6 gap-y-8 sm:grid sm:grid-cols-2 lg:grid-cols-4">
                  {products.map((product) => <MenuProductCard key={product.id} product={product} />)}
                </div>
              </section>
            ) : (
              <div className="pt-2 sm:pt-4">
                {grouped.map((group) => (
                  <section key={group.id} id={`category-${group.slug}`} className="scroll-mt-[calc(10.5rem+env(safe-area-inset-top,0px))] pt-8 sm:scroll-mt-[calc(12rem+env(safe-area-inset-top,0px))] sm:pt-10">
                    <div className="flex items-end justify-between gap-4">
                      <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111111] sm:text-[28px]">{group.name}</h2>
                      <span className="text-[13px] text-[#111111]/40">{group.products.length}</span>
                    </div>
                    <div className="mt-4 sm:hidden">
                      {group.products.map((product) => <MenuProductRow key={product.id} product={product} />)}
                    </div>
                    <div className="mt-5 hidden gap-x-6 gap-y-8 sm:grid sm:grid-cols-2 lg:grid-cols-4">
                      {group.products.map((product) => <MenuProductCard key={product.id} product={product} />)}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
