"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, MapPin, Menu, Minus, Plus, ShoppingBag, Store, Trash2, Truck, X } from "lucide-react";
import { useCartStore, cartItemLineTotal } from "@/stores/cart-store";
import { formatGhs } from "@/lib/format";
import { images } from "@/lib/images";
import { usePricingQuote } from "@/lib/use-pricing-quote";
import { apiFetch } from "@/lib/api";

type Fulfilment = "DELIVERY" | "PICKUP";
type CheckoutDraft = {
  fulfilment?: Fulfilment;
  form?: { address?: string; area?: string; city?: string };
  mapLocation?: { label?: string | null } | null;
  [k: string]: unknown;
};

const DRAFT_KEY = "bijou-checkout-draft";

function readDraft(): CheckoutDraft {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as CheckoutDraft) : {};
  } catch {
    return {};
  }
}

function writeDraft(patch: Partial<CheckoutDraft>) {
  try {
    const next = { ...readDraft(), ...patch };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {}
}

function formatSelectionSummary(selections: { groupName: string; optionLabel: string }[]) {
  return selections.map((s) => `${s.groupName}: ${s.optionLabel}`).join(" ? ");
}

export function CartPageClient() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clear = useCartStore((s) => s.clear);
  const localSubtotal = items.reduce((sum, item) => sum + cartItemLineTotal(item), 0);
  const { quote, byKey } = usePricingQuote(items);
  const subtotal = quote?.subtotalPesewas ?? localSubtotal;
  const discountTotal = quote?.discountTotalPesewas ?? 0;
  const total = quote?.totalPesewas ?? localSubtotal;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("DELIVERY");
  const [deliveryFeePesewas, setDeliveryFeePesewas] = useState<number>(0);
  const [locationLabel, setLocationLabel] = useState<string>("");

  useEffect(() => {
    const draft = readDraft();
    if (draft.fulfilment === "DELIVERY" || draft.fulfilment === "PICKUP") setFulfilment(draft.fulfilment);
    const label =
      (typeof draft.mapLocation?.label === "string" && draft.mapLocation.label) ||
      [draft.form?.area, draft.form?.city].filter(Boolean).join(", ") ||
      draft.form?.address ||
      "";
    setLocationLabel(label);
  }, []);

  useEffect(() => {
    let mounted = true;
    apiFetch<any>("/settings/public")
      .then((d) => {
        if (!mounted) return;
        const fee = d?.settings?.delivery?.baseFeePesewas ?? d?.delivery?.baseFeePesewas ?? d?.data?.settings?.delivery?.baseFeePesewas ?? 0;
        if (typeof fee === "number" && Number.isFinite(fee)) setDeliveryFeePesewas(Math.max(0, Math.round(fee)));
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const deliveryPriceLabel = deliveryFeePesewas > 0 ? formatGhs(deliveryFeePesewas) : "Calculated at checkout";

  function openSheet() {
    const draft = readDraft();
    if (draft.fulfilment === "DELIVERY" || draft.fulfilment === "PICKUP") setFulfilment(draft.fulfilment);
    const label =
      (typeof draft.mapLocation?.label === "string" && draft.mapLocation.label) ||
      [draft.form?.area, draft.form?.city].filter(Boolean).join(", ") ||
      draft.form?.address ||
      "";
    setLocationLabel(label);
    setSheetOpen(true);
  }

  function proceed() {
    writeDraft({ fulfilment });
    setSheetOpen(false);
    router.push("/checkout");
  }

  return (
    <div className="w-full overflow-x-hidden bg-white text-[#080808]">
      <div className="mx-auto w-full max-w-3xl px-4 pb-[220px] pt-2 sm:px-6">
        {/* Top nav */}
        <div className="flex items-center justify-between gap-4 py-2">
          <button type="button" onClick={() => router.back()} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] transition hover:bg-black/[0.04]" aria-label="Back">
            <ChevronLeft size={22} />
          </button>
          <div className="flex items-center gap-2">
            <Link href="/cart" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808]" aria-label="Cart">
              <ShoppingBag size={20} />
              {count > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#668B53] px-1 text-[9px] font-bold text-white">{count}</span>}
            </Link>
            <Link href="/menu" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] transition hover:bg-black/[0.04]" aria-label="Menu">
              <Menu size={20} />
            </Link>
          </div>
        </div>

        {/* Heading */}
        <div className="mt-4 flex items-center justify-between gap-4">
          <h1 className="text-[2rem] font-semibold tracking-[-0.02em] text-[#080808] sm:text-[2.2rem]">My Cart</h1>
          {items.length > 0 && (
            <button type="button" onClick={() => { if (window.confirm("Clear all items from your cart?")) clear(); }} className="text-[14px] font-medium text-[#D93A2B]">
              Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F5F2] text-[#080808]/45">
              <ShoppingBag size={22} />
            </div>
            <h2 className="mt-5 text-[20px] font-semibold text-[#080808]">Your cart is empty</h2>
            <p className="mt-2 max-w-xs text-[14px] leading-6 text-[#080808]/55">Add something you love from the menu.</p>
            <Link href="/menu" className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#080808] px-6 text-[14px] font-semibold text-white">
              Browse menu
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <div>
              {items.map((item) => {
                const q = byKey.get(item.key);
                const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                const original = q ? q.unitPricePesewas * q.quantity : cartItemLineTotal(item);
                const discounted = q ? q.discountPesewas > 0 : false;
                const summary = formatSelectionSummary(item.selections);
                return (
                  <article key={item.key} className="flex items-start gap-4 border-b border-black/[0.08] py-5 last:border-b-0">
                    <div className="relative shrink-0">
                      <Link href={`/menu/${item.slug}`} className="relative block h-[96px] w-[96px] overflow-hidden rounded-lg bg-[#F5F5F2]">
                        <Image src={item.image || images.latte} alt={item.name} fill sizes="96px" className="object-cover" />
                      </Link>
                      <button type="button" onClick={() => removeItem(item.key)} className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#D93A2B] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" aria-label={`Remove ${item.name}`}>
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <Link href={`/menu/${item.slug}`} className="block text-[15px] font-semibold leading-5 text-[#080808]">{item.name}</Link>
                      {summary && <p className="mt-1 text-[12px] leading-5 text-[#080808]/45">{summary}</p>}
                      {item.specialInstructions && <p className="mt-0.5 text-[12px] leading-5 text-[#080808]/40">Note: {item.specialInstructions}</p>}
                      <div className="mt-3">
                        {discounted && <span className="mr-2 text-[12px] text-[#080808]/35 line-through">{formatGhs(original)}</span>}
                        <span className="inline-flex rounded-md bg-[#FBEAE8] px-2.5 py-1 text-[13px] font-semibold text-[#D93A2B]">{formatGhs(line)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-center gap-2 pt-1">
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#58B84A] text-white transition hover:bg-[#4aa83d]" aria-label="Increase quantity">
                        <Plus size={15} strokeWidth={2.4} />
                      </button>
                      <span className="min-w-[18px] text-center text-[15px] font-medium leading-none text-[#080808]" aria-live="polite">{item.quantity}</span>
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#58B84A] bg-white text-[#58B84A] transition hover:bg-[#F3FAF0]" aria-label="Decrease quantity">
                        <Minus size={15} strokeWidth={2.4} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-6">
              <Link href="/menu" className="text-[14px] font-medium text-[#668B53] underline-offset-4 hover:underline">Add more items</Link>
            </div>
          </div>
        )}
      </div>

      {/* Fixed bottom summary */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-[24px] border-t border-black/[0.08] bg-white">
          <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] pt-4 sm:px-6">
            <div className="space-y-2 text-[15px]">
              <div className="flex items-center justify-between">
                <span className="text-[#080808]/80">SubTotal</span>
                <span className="font-medium text-[#080808]">{formatGhs(subtotal)}</span>
              </div>
              {discountTotal > 0 && (
                <div className="flex items-center justify-between text-[14px]">
                  <span className="text-[#668B53]">Discount</span>
                  <span className="text-[#668B53]">-{formatGhs(discountTotal)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#080808]">Total</span>
                <span className="text-[18px] font-semibold text-[#080808]">{formatGhs(total)}</span>
              </div>
            </div>
            <button type="button" onClick={openSheet} className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545]">
              Proceed to checkout
            </button>
          </div>
        </div>
      )}

      {/* Fulfilment selection bottom sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[80]">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/35" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-2xl rounded-t-[24px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-4 shadow-[0_-20px_60px_rgba(0,0,0,0.16)] sm:px-6">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-black/10" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#080808]">Select delivery option</h2>
                <p className="mt-1 text-[13px] text-[#080808]/45">Choose how you want to receive your order.</p>
              </div>
              <button type="button" onClick={() => setSheetOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F5F2] text-[#080808]/70" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-2xl bg-[#FAFAF8] px-4 py-3">
                <div className="flex items-start gap-3">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-[#668B53]" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#080808]/40">Delivery location</p>
                    <p className="mt-1 text-[14px] text-[#080808]">{locationLabel || "Set your location at checkout"}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-start gap-3 border-t border-black/[0.06] pt-3">
                  <Store size={16} className="mt-0.5 shrink-0 text-[#668B53]" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#080808]/40">Service branch</p>
                    <p className="mt-1 text-[14px] text-[#080808]">Bijou Caffe, Kumasi</p>
                  </div>
                </div>
              </div>

              <button type="button" onClick={() => setFulfilment("DELIVERY")} className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition ${fulfilment === "DELIVERY" ? "border-[#668B53] bg-[#F3F7F1]" : "border-black/10 bg-white"}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${fulfilment === "DELIVERY" ? "bg-[#668B53]/12 text-[#4E6E3E]" : "bg-[#F5F5F2] text-[#080808]/60"}`}><Truck size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-[#080808]">Delivery</span>
                  <span className="mt-0.5 block text-[12px] text-[#080808]/50">Delivered to your location</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[14px] font-semibold text-[#080808]">{deliveryPriceLabel}</span>
                  <span className={`mt-2 ml-auto flex h-5 w-5 items-center justify-center rounded-full border ${fulfilment === "DELIVERY" ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{fulfilment === "DELIVERY" && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                </span>
              </button>

              <button type="button" onClick={() => setFulfilment("PICKUP")} className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition ${fulfilment === "PICKUP" ? "border-[#668B53] bg-[#F3F7F1]" : "border-black/10 bg-white"}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${fulfilment === "PICKUP" ? "bg-[#668B53]/12 text-[#4E6E3E]" : "bg-[#F5F5F2] text-[#080808]/60"}`}><Store size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-[#080808]">Pickup</span>
                  <span className="mt-0.5 block text-[12px] text-[#080808]/50">Collect from Bijou Caffe</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[14px] font-semibold text-[#080808]">Free</span>
                  <span className={`mt-2 ml-auto flex h-5 w-5 items-center justify-center rounded-full border ${fulfilment === "PICKUP" ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{fulfilment === "PICKUP" && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                </span>
              </button>
            </div>

            <button type="button" onClick={proceed} className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545]">
              Proceed
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
