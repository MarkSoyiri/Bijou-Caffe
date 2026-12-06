"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import type { Product } from "@bijou/shared";
import { formatGhs } from "@/lib/format";
import { productImage } from "@/lib/images";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useToast } from "@/components/ui/toast";

interface ProductCardProps {
  product: Product;
  large?: boolean;
  className?: string;
}

export function ProductCard({ product, large = false, className = "" }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUiStore((s) => s.openCart);
  const { push } = useToast();
  const unavailable = product.availability !== "AVAILABLE";
  const image = productImage(product);
  const needsCustomization = product.customizationGroups.length > 0;

  function addToCart() {
    if (unavailable) return;
    if (needsCustomization) {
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
  }

  return (
    <article className={`group flex h-full flex-col ${className}`}>
      <div className={`relative overflow-hidden rounded-[1.25rem] bg-brand-offwhite ${large ? "aspect-[16/10]" : "aspect-[4/2.85] sm:aspect-[4/3.45]"}`}>
        <Link href={`/menu/${product.slug}`} className="absolute inset-0 z-10" aria-label={`View ${product.name}`}>
          <Image
            src={image}
            alt={product.name}
            fill
            sizes={large ? "(max-width: 768px) 100vw, 55vw" : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"}
            className="object-cover transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.045]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-brand-black/45 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-90" />
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.popular && !unavailable && (
              <span className="rounded-full bg-accent/90 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">
                Popular
              </span>
            )}
            {unavailable && (
              <span className="rounded-full bg-brand-black/85 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">
                Unavailable
              </span>
            )}
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white opacity-0 backdrop-blur transition duration-500 group-hover:opacity-100 sm:h-9 sm:w-9">
            <ArrowUpRight size={14} />
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-brand-black shadow-float">
          {formatGhs(product.pricePesewas)}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-0.5 pt-2.5 sm:pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {product.category && (
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-brand-black/55">{product.category.name}</p>
            )}
            <h3 className={`mt-1 font-display leading-[0.95] tracking-[0.01em] text-brand-black ${large ? "text-[2rem] sm:text-[2.5rem]" : "text-[1.35rem] sm:text-[1.75rem]"}`}>
              <Link href={`/menu/${product.slug}`} className="transition-colors hover:text-accent">
                {product.name}
              </Link>
            </h3>
          </div>
          <button
            type="button"
            onClick={addToCart}
            disabled={unavailable}
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-black/10 bg-white text-brand-black transition-all duration-300 hover:border-brand-black hover:bg-brand-black hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
            aria-label={needsCustomization ? `Customise ${product.name}` : `Add ${product.name} to bag`}
          >
            <Plus size={16} />
          </button>
        </div>

        {product.description && (
          <p className={`mt-1 line-clamp-2 text-[12px] leading-[1.45] text-brand-black/70 sm:mt-1.5 sm:text-[13px] ${large ? "max-w-lg" : ""}`}>
            {product.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-2 sm:pt-3">
          <Link href={`/menu/${product.slug}`} className="link-underline !text-[11px] !uppercase !tracking-[0.16em]">
            Details
          </Link>
          <button
            type="button"
            onClick={addToCart}
            disabled={unavailable}
            className="rounded-full bg-brand-black px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {unavailable ? "Unavailable" : needsCustomization ? "Customise" : <><span className="sm:hidden">Add</span><span className="hidden sm:inline">Add to bag</span></>}
          </button>
        </div>
      </div>
    </article>
  );
}