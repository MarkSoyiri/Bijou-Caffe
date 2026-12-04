"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { fetchProduct } from "@/lib/menu";
import { formatGhs } from "@/lib/format";
import { productImage } from "@/lib/images";
import { useCartStore, type CartCustomizationSelection } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";

export function ProductDetailClient({ slug }: { slug: string }) {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["product", slug], queryFn: () => fetchProduct(slug) });
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUiStore((s) => s.openCart);
  const { push } = useToast();
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const product = data?.product;

  const selections: CartCustomizationSelection[] = useMemo(() => {
    if (!product) return [];
    const out: CartCustomizationSelection[] = [];
    for (const group of product.customizationGroups) {
      const ids = selected[group.id] || [];
      for (const id of ids) {
        const option = group.options.find((item) => item.id === id);
        if (option) {
          out.push({
            groupId: group.id,
            groupName: group.name,
            optionId: option.id,
            optionLabel: option.label,
            priceDeltaPesewas: option.priceDeltaPesewas,
          });
        }
      }
    }
    return out;
  }, [product, selected]);

  const unitTotal = (product?.pricePesewas ?? 0) + selections.reduce((sum, item) => sum + item.priceDeltaPesewas, 0);
  const unavailable = !product || product.availability !== "AVAILABLE";

  function toggle(groupId: string, optionId: string, type: "single" | "multiple") {
    setSelected((previous) => {
      const current = previous[groupId] || [];
      if (type === "single") return { ...previous, [groupId]: current[0] === optionId ? [] : [optionId] };
      return {
        ...previous,
        [groupId]: current.includes(optionId) ? current.filter((item) => item !== optionId) : [...current, optionId],
      };
    });
  }

  function validate(): string | null {
    if (!product) return "Product not found";
    if (product.availability !== "AVAILABLE") return "This product is currently unavailable";
    for (const group of product.customizationGroups) {
      const count = (selected[group.id] || []).length;
      if (group.required && count < Math.max(1, group.minSelections)) return `Please select an option for ${group.name}`;
      if (group.minSelections && count < group.minSelections) return `Please select at least ${group.minSelections} for ${group.name}`;
      if (group.maxSelections && count > group.maxSelections) return `Please select no more than ${group.maxSelections} for ${group.name}`;
    }
    return null;
  }

  function addToCart() {
    const validationError = validate();
    if (validationError) {
      push(validationError, "error");
      return;
    }
    if (!product) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? null,
      unitPricePesewas: product.pricePesewas,
      quantity: qty,
      selections,
      specialInstructions: "",
    });
    push(`${product.name} added to your bag`, "success");
    openCart();
  }

  if (isLoading) {
    return (
      <div className="container-bijou py-16">
        <LoadingState message="Loading..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-bijou py-16">
        <ErrorState message="This item could not be found, or it is no longer on the menu." onRetry={() => refetch()} />
      </div>
    );
  }

  const image = productImage(product);

  return (
    <div className="container-bijou pb-32 pt-3 sm:pb-12 sm:pt-8">
      <nav className="hidden flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso/45 sm:flex" aria-label="Breadcrumb">
        <Link href="/" className="transition hover:text-forest">Home</Link>
        <span>/</span>
        <Link href="/menu" className="transition hover:text-forest">Menu</Link>
        <span>/</span>
        <span className="truncate text-forest/70">{product.name}</span>
      </nav>

      <Link href="/menu" className="mt-2 inline-flex items-center gap-2 text-[12px] font-semibold text-espresso/65 transition hover:text-forest sm:mt-5">
        <ArrowLeft size={14} /> Back to the menu
      </Link>

      <div className="mt-3 grid gap-4 sm:mt-6 sm:gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 xl:gap-16">
        {/* IMAGE */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem] border border-line bg-sand shadow-soft sm:aspect-[4/4.2] sm:rounded-[2.5rem] lg:aspect-[4/4.5]">
            <Image
              src={image}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/35 via-transparent to-transparent" />
            <div className="absolute inset-x-4 top-4 flex items-start gap-2 sm:inset-x-5 sm:top-5">
              {unavailable && (
                <span className="rounded-full bg-brand-black/85 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">
                  Unavailable
                </span>
              )}
            </div>
          </div>


        </div>

        {/* DETAILS */}
        <div className="min-w-0">
          <p className="eyebrow">{product.category?.name || "The Bijou menu"}</p>
          <h1 className="mt-2 font-display text-[clamp(2rem,8vw,3.5rem)] leading-[0.94] tracking-[0.01em] text-balance text-ink sm:mt-4">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-3">
            <p className="font-display text-2xl text-forest sm:text-3xl">{formatGhs(unitTotal)}</p>
            {selections.length > 0 && <span className="rounded-full bg-leaf-pale px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-forest">With your choices</span>}
          </div>
          {product.description && (
          <p className="mt-2 line-clamp-2 max-w-xl text-[14px] leading-6 text-espresso/70 sm:mt-5 sm:line-clamp-none sm:text-[15px] sm:leading-7">
            {product.description}
          </p>
        )}
          {product.preparationNotes && (
            <p className="mt-2 max-w-xl text-[11px] leading-5 text-espresso/50 sm:mt-3 sm:text-[12px] sm:leading-6">{product.preparationNotes}</p>
          )}

          <div className="mt-4 border-t border-line pt-4 sm:mt-8 sm:pt-8">
            <div className="space-y-4">
              {product.customizationGroups.map((group) => {
                const selectedIds = selected[group.id] || [];
                const selectedOptions = group.options.filter((o) => selectedIds.includes(o.id));
                const isOptional = !group.required;
                const isExpanded = expandedGroups[group.id] ?? !isOptional;

                if (isOptional) {
                  return (
                    <div key={group.id} className="rounded-[1.5rem] border border-line bg-paper p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[12px] font-semibold text-ink">
                            {group.name} <span className="font-normal text-espresso/45">(optional)</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-espresso/45">
                            {selectedOptions.length > 0 ? `${selectedOptions.length} selected` : "Customize your order"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedGroups((prev) => ({ ...prev, [group.id]: !isExpanded }))}
                          className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-leaf-pale/50"
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? "Done" : selectedOptions.length > 0 ? "Edit" : "Add"}
                        </button>
                      </div>

                      {!isExpanded && selectedOptions.length > 0 && (
                        <div className="mt-3 space-y-2" aria-label={`Selected ${group.name}`}>
                          {selectedOptions.map((option) => (
                            <div key={option.id} className="flex items-center justify-between gap-3 rounded-xl bg-leaf-pale/60 px-3 py-2.5">
                              <div className="min-w-0">
                                <p className="text-[12px] font-medium text-ink">{option.label}</p>
                                {option.priceDeltaPesewas > 0 && (
                                  <p className="text-[11px] font-semibold text-forest">+{formatGhs(option.priceDeltaPesewas)}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => toggle(group.id, option.id, group.type)}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-espresso/45 transition hover:bg-white hover:text-clay"
                                aria-label={`Remove ${option.label}`}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {isExpanded && (
                        <div className="mt-3 grid gap-2">
                          {group.options.map((option) => {
                            const checked = selectedIds.includes(option.id);
                            return (
                              <label
                                key={option.id}
                                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition ${
                                  option.isAvailable ? "cursor-pointer" : "cursor-not-allowed opacity-45"
                                } ${checked ? "border-forest bg-leaf-pale/70" : "border-line bg-cream/25 hover:border-forest/20"}`}
                              >
                                <span className="flex items-center gap-3">
                                  <input
                                    type={group.type === "single" ? "radio" : "checkbox"}
                                    name={group.id}
                                    checked={checked}
                                    disabled={!option.isAvailable}
                                    onChange={() => toggle(group.id, option.id, group.type)}
                                    className="h-4 w-4 accent-[#1F3A2C]"
                                  />
                                  <span className="font-medium text-ink">{option.label}</span>
                                </span>
                                {option.priceDeltaPesewas > 0 && (
                                  <span className="shrink-0 text-[12px] font-semibold text-forest">+{formatGhs(option.priceDeltaPesewas)}</span>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <fieldset key={group.id} className="rounded-[1.5rem] border border-line bg-paper p-4 sm:p-5">
                    <legend className="px-2 text-[12px] font-semibold text-ink">
                      {group.name} <span className="text-clay">*</span> <span className="ml-1 font-normal text-espresso/45">(Required)</span>
                    </legend>
                    <div className="mt-3 grid gap-2">
                      {group.options.map((option) => {
                        const checked = selectedIds.includes(option.id);
                        return (
                          <label
                            key={option.id}
                            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition ${
                              option.isAvailable ? "cursor-pointer" : "cursor-not-allowed opacity-45"
                            } ${checked ? "border-forest bg-leaf-pale/70" : "border-line bg-cream/25 hover:border-forest/20"}`}
                          >
                            <span className="flex items-center gap-3">
                              <input
                                type={group.type === "single" ? "radio" : "checkbox"}
                                name={group.id}
                                checked={checked}
                                disabled={!option.isAvailable}
                                onChange={() => toggle(group.id, option.id, group.type)}
                                className="h-4 w-4 accent-[#1F3A2C]"
                              />
                              <span className="font-medium text-ink">{option.label}</span>
                            </span>
                            {option.priceDeltaPesewas > 0 && (
                              <span className="shrink-0 text-[12px] font-semibold text-forest">+{formatGhs(option.priceDeltaPesewas)}</span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}

              <div className="hidden sm:block">
                <div className="flex items-center gap-4 rounded-[1.5rem] border border-line bg-cream/30 p-3">
                  <div className="inline-flex h-12 shrink-0 items-center rounded-full border border-line bg-paper px-1">
                    <button
                      type="button"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream"
                      onClick={() => setQty((value) => Math.max(1, value - 1))}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
                    <button
                      type="button"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream"
                      onClick={() => setQty((value) => value + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <Button onClick={addToCart} disabled={unavailable} size="lg" className="h-12 min-w-0 flex-1 rounded-full px-6 text-[14px]">
                    <ShoppingBag size={17} />
                    <span className="truncate">{unavailable ? "Currently unavailable" : `Add to bag - ${formatGhs(unitTotal * qty)}`}</span>
                  </Button>
                </div>
              </div>

              <p className="text-[11px] leading-5 text-espresso/45">
                Final totals, delivery fees, and availability are confirmed by the kitchen at checkout.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-cream/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="inline-flex h-12 shrink-0 items-center rounded-full border border-line bg-paper px-1 shadow-soft">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream"
              onClick={() => setQty((value) => Math.max(1, value - 1))}
              aria-label="Decrease quantity"
            >
              <Minus size={16} />
            </button>
            <span className="w-9 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream"
              onClick={() => setQty((value) => value + 1)}
              aria-label="Increase quantity"
            >
              <Plus size={16} />
            </button>
          </div>
          <Button onClick={addToCart} disabled={unavailable} size="lg" className="h-12 min-w-0 flex-1 rounded-full px-4 text-[13px] shadow-soft sm:px-6 sm:text-[14px]">
            <ShoppingBag size={17} className="shrink-0" />
            <span className="whitespace-nowrap">{unavailable ? "Unavailable" : `Add to bag - ${formatGhs(unitTotal * qty)}`}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
