"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Minus, Plus } from "lucide-react";
import { fetchProduct } from "@/lib/menu";
import { formatGhs } from "@/lib/format";
import { productImage } from "@/lib/images";
import { useCartStore, type CartCustomizationSelection } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useToast } from "@/components/ui/toast";
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";

export function ProductDetailClient({ slug }: { slug: string }) {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["product", slug], queryFn: () => fetchProduct(slug) });
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUiStore((s) => s.openCart);
  const { push } = useToast();
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});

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
    push(`${product.name} added to your cart`, "success");
    openCart();
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-[calc(env(safe-area-inset-top,0px)+2rem)] sm:px-6">
        <LoadingState message="Loading..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-[calc(env(safe-area-inset-top,0px)+2rem)] sm:px-6">
        <ErrorState message="This item could not be found, or it is no longer on the menu." onRetry={() => refetch()} />
      </div>
    );
  }

  const image = productImage(product);

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#111111]">
      <div className="mx-auto w-full max-w-6xl pb-[calc(132px+env(safe-area-inset-bottom,0px))] sm:pb-[calc(120px+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto w-full max-w-3xl">
          <div className="px-0 pt-[env(safe-area-inset-top,0px)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] lg:px-8">
            <div className="relative aspect-[4/3.1] overflow-hidden bg-[#F7F7F5] sm:aspect-[16/9] sm:rounded-3xl">
              <Image
                src={image}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3 sm:p-4">
                <Link
                  href="/menu"
                  className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-[#111111] shadow-[0_4px_14px_rgba(0,0,0,0.10)] ring-1 ring-black/[0.06] backdrop-blur transition hover:bg-white"
                  aria-label="Back to menu"
                >
                  <ArrowLeft size={18} />
                </Link>
                {unavailable && (
                  <span className="inline-flex rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-medium text-[#111111] shadow-sm ring-1 ring-black/5">
                    Currently unavailable
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="px-4 sm:px-6 lg:px-8">
            <div className="mt-6 sm:mt-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111]/45">
                {product.category?.name || "Bijou Menu"}
              </p>
              <h1 className="mt-3 text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-[#111111] sm:text-[2.6rem]">
                {product.name}
              </h1>
              {product.description && (
                <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[#111111]/68 sm:text-[16px]">
                  {product.description}
                </p>
              )}
              {product.preparationNotes && (
                <p className="mt-3 max-w-2xl text-[13px] leading-6 text-[#111111]/50">
                  {product.preparationNotes}
                </p>
              )}
            </div>

          {product.customizationGroups.length > 0 && (
            <div className="mt-8 space-y-8 sm:mt-10">
              {product.customizationGroups.map((group) => {
                const selectedIds = selected[group.id] || [];
                return (
                  <section key={group.id} aria-labelledby={`group-${group.id}`} className="border-t border-black/[0.08] pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 id={`group-${group.id}`} className="text-[17px] font-semibold tracking-[-0.01em] text-[#111111] sm:text-[18px]">
                          {group.name}
                        </h2>
                        <p className="mt-1 text-[13px] text-[#111111]/50">
                          {group.required ? "Required" : "Optional"}
                          {group.type === "multiple" && group.maxSelections ? ` · Choose up to ${group.maxSelections}` : ""}
                          {group.type === "multiple" && !group.maxSelections && !group.required ? " · Choose any" : ""}
                        </p>
                      </div>
                      {group.required ? (
                        <span className="shrink-0 rounded-full bg-[#7ACD5D]/12 px-2.5 py-1 text-[11px] font-medium text-[#4F8F3A]">
                          Required
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {group.options.map((option) => {
                        const checked = selectedIds.includes(option.id);
                        const inputType = group.type === "single" ? "radio" : "checkbox";
                        return (
                          <label
                            key={option.id}
                            className={`flex min-h-[64px] items-start gap-3 rounded-2xl border px-3.5 py-3 transition sm:px-4 ${
                              option.isAvailable
                                ? "cursor-pointer"
                                : "cursor-not-allowed opacity-45"
                            } ${
                              checked
                                ? "border-[#7ACD5D] bg-[#7ACD5D]/[0.08]"
                                : "border-black/10 bg-white hover:border-black/20"
                            }`}
                          >
                            <input
                              type={inputType}
                              name={group.id}
                              checked={checked}
                              disabled={!option.isAvailable}
                              onChange={() => toggle(group.id, option.id, group.type)}
                              className="sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition ${
                                group.type === "single" ? "rounded-full" : "rounded-[6px]"
                              } ${
                                checked
                                  ? "border-[#7ACD5D] bg-[#7ACD5D] text-white"
                                  : "border-black/25 bg-white"
                              }`}
                            >
                              {checked && (group.type === "single" ? <span className="h-2 w-2 rounded-full bg-white" /> : <Check size={12} strokeWidth={3} />)}
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block text-[14px] font-medium leading-5 text-[#111111] sm:text-[15px]">
                                {option.label}
                              </span>
                              {option.priceDeltaPesewas > 0 && (
                                <span className="mt-1 block text-[12px] font-medium text-[#111111]/55 sm:text-[13px]">
                                  +{formatGhs(option.priceDeltaPesewas)}
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-black/[0.08] bg-white/[0.96] backdrop-blur supports-[backdrop-filter]:bg-white/[0.92]">
        <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center justify-between gap-4 sm:contents">
              <div className="min-w-0 shrink-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#111111]/40">Price</p>
                <p className="mt-0.5 text-[18px] font-semibold tracking-[-0.01em] text-[#111111] sm:text-[20px]" aria-live="polite">
                  {formatGhs(unitTotal * qty)}
                </p>
              </div>

              <div className="inline-flex h-12 shrink-0 items-center rounded-full border border-black/10 bg-white px-1 sm:ml-auto">
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#111111] transition hover:bg-black/[0.04] disabled:opacity-40"
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                >
                  <Minus size={16} />
                </button>
                <span className="min-w-[36px] text-center text-[15px] font-semibold text-[#111111]" aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#111111] transition hover:bg-black/[0.04]"
                  onClick={() => setQty((value) => value + 1)}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={addToCart}
              disabled={unavailable}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-5 text-[15px] font-semibold text-white transition hover:bg-[#567545] disabled:cursor-not-allowed disabled:bg-black/10 disabled:text-black/35 sm:min-w-[220px] sm:w-auto"
            >
              {unavailable ? "Unavailable" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

