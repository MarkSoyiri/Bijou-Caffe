"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCartStore, cartItemLineTotal, cartItemUnitTotal } from "@/stores/cart-store";
import { formatGhs } from "@/lib/format";
import { images } from "@/lib/images";
import { Reveal } from "./reveal";
import { usePricingQuote } from "@/lib/use-pricing-quote";

export function CartPageClient() {
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const localSubtotal = items.reduce((sum, item) => sum + cartItemLineTotal(item), 0);
  const { quote, byKey } = usePricingQuote(items);
  const subtotal = quote?.totalPesewas ?? localSubtotal;
  const discountTotal = quote?.discountTotalPesewas ?? 0;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="container-bijou pb-16 pt-8 sm:pt-12">
      <Reveal>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">
              
              Your bag
            </p>
            <h1 className="display-xl mt-4 text-balance text-ink">
              Ready when <span className="italic-accent">you are.</span>
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-espresso/70">
              {items.length > 0
                ? `${count} ${count === 1 ? "item" : "items"}`
                : "Your bag is empty."}
            </p>
          </div>
          <Link href="/menu" className="link-underline shrink-0">
            Keep exploring <ArrowUpRight size={14} />
          </Link>
        </div>
      </Reveal>

      {items.length === 0 ? (
        <Reveal className="mt-10">
          <div className="surface grid overflow-hidden p-3 sm:p-4 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="relative min-h-[260px] overflow-hidden rounded-[1.6rem] bg-sand sm:min-h-[340px] sm:rounded-[1.9rem]">
              <Image src={images.croissant} alt="Fresh pastries at BIJOU" fill sizes="(max-width: 1024px) 100vw, 38vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/45 to-transparent" />
            </div>
            <div className="flex flex-col justify-center px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-leaf-pale text-forest">
                <ShoppingBag size={20} strokeWidth={1.7} />
              </span>
              <h2 className="display-md mt-5 text-ink">Your bag is empty.</h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-espresso/70">
                Browse the menu and add something you love.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/menu" className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep">
                  Explore the menu <ArrowRight size={15} />
                </Link>
                <Link href="/#visit" className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:bg-cream">
                  Visit us
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
          <div className="space-y-3">
            {items.map((item, index) => (
              <Reveal key={item.key} delay={index * 0.04}>
                <article className="flex gap-3 rounded-[1.5rem] border border-line bg-paper p-3 shadow-[0_1px_2px_rgba(23,20,17,0.02)] sm:gap-4 sm:rounded-[1.75rem] sm:p-4">
                  <Link href={`/menu/${item.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-[1.1rem] bg-sand sm:h-32 sm:w-28">
                    <Image src={item.image || images.latte} alt={item.name} fill sizes="112px" className="object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/menu/${item.slug}`} className="font-display text-xl leading-tight text-ink transition hover:text-forest sm:text-2xl">
                          {item.name}
                        </Link>
                        <p className="mt-1 text-[11px] text-espresso/55">{formatGhs(cartItemUnitTotal(item))} each</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-espresso/40 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {item.selections.length > 0 && (
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-espresso/55">
                        {item.selections.map((selection) => `${selection.groupName}: ${selection.optionLabel}`).join(" · ")}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="mt-1 line-clamp-1 text-[11px] leading-5 text-espresso/45">Note: {item.specialInstructions}</p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                      <div className="inline-flex items-center rounded-full border border-line bg-cream/50 p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-paper"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold" aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-paper"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      {(() => {
                        const q = byKey.get(item.key);
                        const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                        const original = q ? q.unitPricePesewas * q.quantity : cartItemLineTotal(item);
                        const discounted = q ? q.discountPesewas > 0 : false;
                        return (
                          <p className="text-right font-display text-xl text-forest">
                            {discounted && <span className="mr-1.5 text-[11px] font-normal text-espresso/45 line-through">{formatGhs(original)}</span>}
                            {formatGhs(line)}
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}

            <div className="pt-2">
              <Link href="/menu" className="link-underline !text-[11px] !uppercase !tracking-[0.16em]">
                Add something else <Plus size={13} />
              </Link>
            </div>
          </div>

          <aside className="lg:sticky lg:top-28">
            <div className="surface p-6 sm:p-7">
              <p className="eyebrow">
                
                Order summary
              </p>
              <h2 className="mt-3 font-display text-3xl text-ink">Your total</h2>

              <div className="mt-6 space-y-3 text-sm">
                {discountTotal > 0 && (
                  <div className="flex items-center justify-between text-accent">
                    <span>Discount</span>
                    <span>-{formatGhs(discountTotal)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-espresso/65">Subtotal</span>
                  <span className="font-semibold text-ink">{formatGhs(quote?.subtotalPesewas ?? localSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-espresso/65">Delivery</span>
                  <span className="text-[12px] text-espresso/45">Calculated at checkout</span>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-4">
                  <span className="font-display text-xl text-ink">Total</span>
                  <span className="font-display text-2xl text-forest">{formatGhs(subtotal)}</span>
                </div>
              </div>

              <p className="mt-4 text-[11px] leading-5 text-espresso/45">
                Final totals, delivery fees, and availability are validated by the backend during checkout.
              </p>

              <Link
                href="/checkout"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-cream-light transition hover:bg-forest-deep"
              >
                Proceed to checkout <ArrowRight size={15} />
              </Link>
              <Link href="/menu" className="mt-2 flex w-full items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:bg-cream">
                Continue shopping
              </Link>

              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-cream/50 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-forest">
                  <ShoppingBag size={15} />
                </span>
                <p className="text-[11px] leading-5 text-espresso/60">
                  Delivery and pickup options are selected at checkout.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
