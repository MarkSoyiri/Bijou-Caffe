"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@bijou/shared";
import { fetchCategories, fetchMenu, fetchProducts } from "@/lib/menu";
import { markMenuEntered } from "@/lib/visitor-preference";
import { categoryImage, images, productImage } from "@/lib/images";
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
    push(`${product.name} added to your bag`, "success");
    openCart();
  };
}

function FeaturedBanner({ products }: { products: Product[] }) {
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

  return (
    <section className="container-bijou pt-4 sm:pt-6">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-brand-black sm:rounded-[2rem]">
        <div className="relative min-h-[200px] sm:min-h-[260px] lg:min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={product.id}
              initial={{ opacity: 0.4, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.4 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
          <div className="absolute inset-0 bg-gradient-to-r from-brand-black/80 via-brand-black/45 to-brand-black/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-black/55 via-transparent to-brand-black/10" />

          <div className="relative z-10 flex min-h-[200px] flex-col justify-end p-5 sm:min-h-[260px] sm:p-7 lg:min-h-[300px] lg:p-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">Featured</p>
            <h2 className="mt-2 max-w-xl font-display text-[clamp(2rem,6vw,4rem)] leading-[0.9] tracking-[0.01em] text-white">
              {product.name}
            </h2>
            <p className="mt-2 text-sm font-semibold text-white/80">{formatGhs(product.pricePesewas)}</p>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 sm:justify-start sm:gap-3">
              <button
                type="button"
                onClick={() => addToCart(product)}
                disabled={product.availability !== "AVAILABLE"}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-brand-black transition hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:px-6 sm:py-3 sm:text-sm"
              >
                {product.availability !== "AVAILABLE" ? "Unavailable" : product.customizationGroups.length > 0 ? "Customise" : "Order Now"}
                <ArrowRight size={15} />
              </button>
              <Link
                href={`/menu/${product.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-white hover:text-brand-black sm:px-5 sm:py-3 sm:text-sm"
              >
                View
              </Link>
            </div>
          </div>

          {slides.length > 1 && (
            <>
              <div className="absolute bottom-5 right-5 z-10 hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-brand-black/20 text-white backdrop-blur transition hover:bg-white hover:text-brand-black"
                  aria-label="Previous featured item"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setIndex((i) => (i + 1) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-brand-black/20 text-white backdrop-blur transition hover:bg-white hover:text-brand-black"
                  aria-label="Next featured item"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="absolute bottom-4 left-5 z-10 flex items-center gap-1.5 sm:left-8 lg:left-10">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to featured item ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-accent" : "w-1.5 bg-white/45 hover:bg-white/70"}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>


    </section>
  );
}

function CategoryRow({
  categories,
  active,
  onSelect,
}: {
  categories: { id: string; name: string; slug: string; image?: string | null }[];
  active: string;
  onSelect: (slug: string) => void;
}) {
  return (
    <section className="container-bijou pt-8 sm:pt-10">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl tracking-[0.01em] text-brand-black sm:text-3xl">Categories</h2>
      </div>
      <div className="-mx-4 mt-4 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-0 sm:px-0">
        <button type="button" onClick={() => onSelect("")} className="group flex w-[72px] shrink-0 flex-col items-center gap-2 sm:w-[84px]">
          <span
            className={`relative flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-2 transition sm:h-[76px] sm:w-[76px] ${
              active === "" ? "border-accent bg-accent/10" : "border-brand-black/10 bg-brand-offwhite group-hover:border-brand-black/25"
            }`}
          >
            <span className={`font-display text-xl ${active === "" ? "text-accent" : "text-brand-black"}`}>All</span>
          </span>
          <span className={`text-center text-[11px] font-medium leading-tight ${active === "" ? "text-accent" : "text-brand-black/70"}`}>All</span>
        </button>
        {categories.map((cat) => {
          const isActive = active === cat.slug;
          const img = categoryImage(cat.slug, cat.image);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.slug)}
              className="group flex w-[72px] shrink-0 flex-col items-center gap-2 sm:w-[84px]"
            >
              <span
                className={`relative h-[68px] w-[68px] overflow-hidden rounded-full border-2 transition sm:h-[76px] sm:w-[76px] ${
                  isActive ? "border-accent" : "border-brand-black/10 group-hover:border-brand-black/25"
                }`}
              >
                <Image src={img} alt={cat.name} fill sizes="76px" className="object-cover transition duration-500 group-hover:scale-105" />
                {isActive && <span className="absolute inset-0 rounded-full ring-2 ring-inset ring-accent/20" />}
              </span>
              <span className={`text-center text-[11px] font-medium leading-tight ${isActive ? "text-accent" : "text-brand-black/70"}`}>
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function CompactProductCard({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const unavailable = product.availability !== "AVAILABLE";
  const image = productImage(product);

  return (
    <article className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-brand-offwhite sm:aspect-[4/3.1]">
        <Link href={`/menu/${product.slug}`} className="absolute inset-0 z-10" aria-label={`View ${product.name}`}>
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 72vw, (max-width: 1024px) 40vw, 25vw"
            className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.04]"
          />
        </Link>
        {(product.popular || unavailable) && (
          <span className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white ${unavailable ? "bg-brand-black/85" : "bg-accent/90"}`}>
            {unavailable ? "Unavailable" : "Popular"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-2.5">
        <Link href={`/menu/${product.slug}`} className="line-clamp-2 font-display text-[1.25rem] leading-[0.95] tracking-[0.01em] text-brand-black transition hover:text-accent sm:text-[1.4rem]">
          {product.name}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <p className="text-sm font-semibold text-brand-black">{formatGhs(product.pricePesewas)}</p>
          <button
            type="button"
            onClick={() => addToCart(product)}
            disabled={unavailable}
            aria-label={product.customizationGroups.length > 0 ? `Customise ${product.name}` : `Add ${product.name} to bag`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-black text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const categoriesQuery = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const productsQuery = useQuery({
    queryKey: ["products", { category, search: debounced }],
    queryFn: () => fetchProducts({ category: category || undefined, search: debounced || undefined, limit: 24 }),
  });
  const menuQuery = useQuery({ queryKey: ["menu"], queryFn: fetchMenu });

  const categories = categoriesQuery.data?.categories ?? [];
  const rawProducts = productsQuery.data?.items ?? [];
  const products = [...rawProducts].sort((a, b) => {
    const ad = a.category?.slug === "drinks" ? 1 : 0;
    const bd = b.category?.slug === "drinks" ? 1 : 0;
    return ad - bd;
  });
  const mainPlateProducts = products.filter((p) => p.category?.slug === "main-plates");
  const quickPlateProducts = products.filter((p) => p.category?.slug === "quick-plates");
  const drinkProducts = products.filter((p) => p.category?.slug === "drinks");
  const foodProducts = products.filter((p) => p.category?.slug !== "drinks");
  const activeCategory = categories.find((item) => item.slug === category);

  const featured = useMemo(() => {
    const picks = products.filter((p) => p.featured || p.popular);
    return (picks.length > 0 ? picks : products).slice(0, 5);
  }, [products]);

  const signatureProducts = useMemo(() => {
    const all = menuQuery.data?.products ?? [];
    return all
      .filter((p) => p.signature)
      .sort((a, b) => (a.signatureOrder ?? 0) - (b.signatureOrder ?? 0) || a.name.localeCompare(b.name));
  }, [menuQuery.data?.products]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const scrollToSignature = () => {
      if (window.location.hash !== "#signature") return;
      const el = document.getElementById("signature");
      if (!el) return;
      window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    };
    scrollToSignature();
    window.addEventListener("hashchange", scrollToSignature);
    return () => window.removeEventListener("hashchange", scrollToSignature);
  }, [signatureProducts.length, menuQuery.isLoading]);

  const popular = useMemo(() => {
    const picks = products.filter((p) => p.popular || p.featured);
    return (picks.length > 0 ? picks : products).slice(0, 8);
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
  }

  const hasFilters = Boolean(debounced || category);
  const showPopular = !hasFilters && popular.length > 0;

  return (
    <div className="pb-14">
      {/* MENU HEADER */}
      <div className="sticky top-[72px] z-30 border-b border-brand-black/[0.08] bg-white/94 backdrop-blur-xl sm:top-20">
        <div className="container-bijou py-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <label className="relative block min-w-0 flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-black/40" />
              <input
                ref={searchRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search the menu..."
                className="w-full rounded-2xl border border-brand-black/[0.08] bg-brand-offwhite/80 py-3 pl-11 pr-11 text-[14px] text-brand-black shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] outline-none transition placeholder:text-brand-black/40 focus:border-accent/40 focus:bg-white focus:shadow-[0_0_0_4px_rgba(102,139,83,0.10)]"
                aria-label="Search the menu"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-brand-black/40 transition hover:bg-brand-black/5 hover:text-brand-black"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[12px] font-semibold transition ${
                filtersOpen || category ? "border-accent bg-accent/10 text-accent" : "border-brand-black/10 bg-white text-brand-black hover:bg-brand-offwhite"
              }`}
              aria-expanded={filtersOpen}
              aria-label="Open filters"
            >
              <SlidersHorizontal size={15} />
              <span className="hidden sm:inline">Filter</span>
            </button>
          </div>

          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pt-3">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-black/50">Category</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onCategory("")}
                      className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                        category === "" ? "bg-accent text-white" : "bg-brand-offwhite text-brand-black hover:bg-brand-black/5"
                      }`}
                    >
                      All
                    </button>
                    {categories.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onCategory(item.slug)}
                        className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                          category === item.slug ? "bg-accent text-white" : "bg-brand-offwhite text-brand-black hover:bg-brand-black/5"
                        }`}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {!hasFilters && <FeaturedBanner products={featured} />}

      <CategoryRow categories={categories} active={category} onSelect={onCategory} />

      {!hasFilters && (
        <section id="signature" className="container-bijou scroll-mt-28 pt-10 sm:pt-12">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-accent">Our Signatures</p>
            <h2 className="mt-1 font-display text-3xl tracking-[0.01em] text-brand-black sm:text-4xl">Signature Foods</h2>
          </div>
          {signatureProducts.length > 0 ? (
            <div className="-mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
              {signatureProducts.map((product) => (
                <div key={product.id} className="min-w-[58vw] snap-start sm:min-w-0">
                  <CompactProductCard product={product} />
                </div>
              ))}
            </div>
          ) : !menuQuery.isLoading ? (
            <p className="mt-4 text-sm text-brand-black/60">Signature dishes will appear here soon.</p>
          ) : null}
        </section>
      )}

      {showPopular && (
        <section className="container-bijou pt-10 sm:pt-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brand-black/50">Popular picks</p>
              <h2 className="mt-1 font-display text-3xl tracking-[0.01em] text-brand-black sm:text-4xl">Customer favourites</h2>
            </div>
            <Link href="/menu" onClick={(e) => { if (hasFilters) { e.preventDefault(); clearFilters(); } }} className="shrink-0 text-[12px] font-semibold text-brand-black/60 transition hover:text-accent">
              View all
            </Link>
          </div>

          <div className="-mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {popular.map((product) => (
              <div key={product.id} className="min-w-[72vw] snap-start sm:min-w-0">
                <CompactProductCard product={product} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="container-bijou pt-10 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brand-black/50">
              {activeCategory ? activeCategory.name : hasFilters ? "Results" : "All items"}
            </p>
            <h2 className="mt-1 font-display text-3xl tracking-[0.01em] text-brand-black sm:text-4xl">
              {activeCategory ? activeCategory.name : hasFilters ? "Search results" : "Browse the menu"}
            </h2>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="text-[12px] font-semibold text-brand-black/60 transition hover:text-accent">
              Clear filters
            </button>
          )}
        </div>

        {(categoriesQuery.isLoading || productsQuery.isLoading) && <div className="mt-8"><LoadingState message="Loading..." /></div>}

        {productsQuery.error && (
          <div className="mt-8">
            <ErrorState message="We could not load the menu. Please try again." onRetry={() => productsQuery.refetch()} />
          </div>
        )}

        {!productsQuery.isLoading && !productsQuery.error && products.length === 0 && (
          <div className="mt-8 rounded-[1.75rem] border border-brand-black/10 bg-brand-offwhite p-8 text-center sm:p-12">
            <p className="font-display text-3xl tracking-[0.01em] text-brand-black">No items found</p>
            <p className="mt-2 text-sm text-brand-black/60">Try a different search or category.</p>
            <button type="button" onClick={clearFilters} className="mt-5 rounded-full bg-brand-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent">
              Clear filters
            </button>
          </div>
        )}

        {products.length > 0 && (
          <>
            {(!activeCategory && drinkProducts.length > 0 && foodProducts.length > 0) ? (
              <>
                {mainPlateProducts.length > 0 && (
                  <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
                    {mainPlateProducts.map((product) => (
                      <CompactProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
                {quickPlateProducts.length > 0 && (
                  <>
                    <div className="mt-10 sm:mt-12">
                      <h3 className="font-display text-2xl tracking-[0.01em] text-brand-black sm:text-3xl">Quick Plates</h3>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
                      {quickPlateProducts.map((product) => (
                        <CompactProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </>
                )}
                <div className="mt-10 sm:mt-12">
                  <h3 className="font-display text-2xl tracking-[0.01em] text-brand-black sm:text-3xl">Drinks</h3>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
                  {drinkProducts.map((product) => (
                    <CompactProductCard key={product.id} product={product} />
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <CompactProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
