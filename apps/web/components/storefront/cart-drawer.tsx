"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCartStore, cartItemLineTotal, cartItemUnitTotal } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { formatGhs } from "@/lib/format";
import { images } from "@/lib/images";
import { usePricingQuote } from "@/lib/use-pricing-quote";

export function CartDrawer() {
  const open = useUiStore((s) => s.cartOpen);
  const close = useUiStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const localSubtotal = items.reduce((sum, item) => sum + cartItemLineTotal(item), 0);
  const { quote, byKey } = usePricingQuote(items);
  const subtotal = quote?.totalPesewas ?? localSubtotal;
  const discountTotal = quote?.discountTotalPesewas ?? 0;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90]" initial={false}>
          <motion.button
            type="button"
            aria-label="Close bag"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 h-full w-full cursor-default bg-brand-black/50 backdrop-blur-[3px]"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white pt-[env(safe-area-inset-top,0px)] shadow-lift sm:rounded-l-[2rem]"
          >
            <div className="flex items-center justify-between border-b border-brand-black/10 px-5 py-5 sm:px-6">
              <div>
                <p className="eyebrow">
                  
                  Your bag
                </p>
                <h2 className="mt-2 font-display text-4xl tracking-[0.02em] text-brand-black">
                  {count > 0 ? `${count} ${count === 1 ? "item" : "items"}` : "Nothing yet"}
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="flex h-10 w-10 select-none items-center justify-center rounded-full border border-brand-black/10 text-brand-black transition active:scale-[0.97] hover:bg-brand-black hover:text-white [touch-action:manipulation]"
                aria-label="Close bag"
              >
                <X size={17} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-offwhite text-brand-black">
                  <ShoppingBag size={24} strokeWidth={1.6} />
                </span>
                <h3 className="mt-6 font-display text-4xl tracking-[0.02em] text-brand-black">Your bag is empty.</h3>
                <p className="mt-3 max-w-xs text-sm leading-6 text-muted">
                  Add your favourites to get started.
                </p>
                <Link
                  href="/menu"
                  onClick={close}
                  className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent"
                >
                  Explore the menu <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-5">
                  {items.map((item) => (
                    <motion.article key={item.key} layout className="flex gap-3 rounded-3xl border border-brand-black/10 bg-brand-offwhite/50 p-3">
                      <Link href={`/menu/${item.slug}`} onClick={close} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-brand-offwhite">
                        <Image src={item.image || images.burger} alt={item.name} fill sizes="80px" className="object-cover" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link href={`/menu/${item.slug}`} onClick={close} className="font-display text-2xl leading-none tracking-[0.01em] text-brand-black hover:text-accent">
                              {item.name}
                            </Link>
                            <p className="mt-1 text-[11px] text-muted">{formatGhs(cartItemUnitTotal(item))} each</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-600"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {item.selections.length > 0 && (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted">
                            {item.selections.map((s) => `${s.groupName}: ${s.optionLabel}`).join(" · ")}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full border border-brand-black/10 bg-white">
                            <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-brand-offwhite" aria-label="Decrease quantity">
                              <Minus size={12} />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                            <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-brand-offwhite" aria-label="Increase quantity">
                              <Plus size={12} />
                            </button>
                          </div>
                          {(() => {
                            const q = byKey.get(item.key);
                            const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                            const original = q ? q.unitPricePesewas * q.quantity : cartItemLineTotal(item);
                            const discounted = q ? q.discountPesewas > 0 : false;
                            return (
                              <p className="text-right text-sm font-semibold text-brand-black">
                                {discounted && <span className="mr-1.5 text-[11px] font-normal text-brand-black/40 line-through">{formatGhs(original)}</span>}
                                {formatGhs(line)}
                              </p>
                            );
                          })()}
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>

                <div className="border-t border-brand-black/10 bg-white px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-5 sm:px-6">
                  {discountTotal > 0 && (
                    <div className="mb-1 flex items-center justify-between text-sm text-accent">
                      <span>Discount</span>
                      <span>-{formatGhs(discountTotal)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">Subtotal</span>
                    <span className="font-display text-3xl tracking-[0.02em] text-brand-black">{formatGhs(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">Delivery is calculated at checkout.</p>
                  <Link href="/checkout" onClick={close} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-black px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-accent">
                    Checkout <ArrowRight size={15} />
                  </Link>
                  <Link href="/cart" onClick={close} className="mt-2 flex w-full items-center justify-center rounded-full border border-brand-black/10 px-6 py-3 text-sm font-semibold text-brand-black transition hover:bg-brand-offwhite">
                    View full bag
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
