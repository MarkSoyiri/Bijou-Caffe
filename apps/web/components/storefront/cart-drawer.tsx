"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Bike, CreditCard, Crosshair, Loader2, MapPin, Menu, Minus, Plus, ShoppingBag, Store, Trash2, X } from "lucide-react";
import { useCartStore, cartItemLineTotal } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { formatGhs } from "@/lib/format";
import { images } from "@/lib/images";
import { usePricingQuote } from "@/lib/use-pricing-quote";
import { apiFetch } from "@/lib/api";

const DeliveryLocationMap = dynamic(() => import("@/components/ui/delivery-location-map").then((m) => m.DeliveryLocationMap), { ssr: false });

type Fulfilment = "DELIVERY" | "PICKUP";
type DeliveryMethod = "RIDER" | "DRIVER";
type DeliveryMapLocation = { lat: number; lng: number; accuracy: number | null; source: "GPS" | "MAP"; capturedAt: string | null; label?: string | null };
type LocationSearchResult = { placeId: string; displayName: string; lat: number; lng: number; area?: string; addressLine?: string };
type CheckoutDraft = {
  fulfilment?: Fulfilment;
  deliveryMethod?: DeliveryMethod;
  form?: { address?: string; area?: string; city?: string };
  mapLocation?: DeliveryMapLocation | null;
  [k: string]: unknown;
};
const DRAFT_KEY = "bijou-checkout-draft";
function readDraft(): CheckoutDraft { if (typeof window === "undefined") return {}; try { const raw = localStorage.getItem(DRAFT_KEY); return raw ? (JSON.parse(raw) as CheckoutDraft) : {}; } catch { return {}; } }
function writeDraft(patch: Partial<CheckoutDraft>) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...readDraft(), ...patch })); } catch {} }
function isOutsideKumasi(label?: string | null) {
  const v = String(label || "").toLowerCase();
  if (!v.trim()) return false;
  return !(v.includes("kumasi") || v.includes("ashanti"));
}

export function CartDrawer() {
  const open = useUiStore((s) => s.cartOpen);
  const close = useUiStore((s) => s.closeCart);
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
  const pathname = usePathname();
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);

  const [deliverySheetOpen, setDeliverySheetOpen] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("DELIVERY");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("RIDER");
  const [deliveryFeePesewas, setDeliveryFeePesewas] = useState<number>(0);
  const [locationLabel, setLocationLabel] = useState<string>("");
  const [hasLocation, setHasLocation] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [draftMapLocation, setDraftMapLocation] = useState<DeliveryMapLocation | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<LocationSearchResult[]>([]);
  const [locationSearchLoading, setLocationSearchLoading] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [locationSearchTouched, setLocationSearchTouched] = useState(false);
  const [locStatus, setLocStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [locError, setLocError] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"PAYSTACK">("PAYSTACK");
  const [customer, setCustomer] = useState<{ fullName: string; phone: string; email: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { if (deliverySheetOpen) setDeliverySheetOpen(false); else close(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKeyDown); };
  }, [open, close, deliverySheetOpen]);

  useEffect(() => { close(); setDeliverySheetOpen(false); }, [pathname, close]);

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

  function syncLocationFromDraft() {
    const draft = readDraft();
    const label = (typeof draft.mapLocation?.label === "string" && draft.mapLocation.label) || [draft.form?.area, draft.form?.city].filter(Boolean).join(", ") || draft.form?.address || "";
    setLocationLabel(label);
    const loc = draft.mapLocation && typeof draft.mapLocation.lat === "number" && typeof draft.mapLocation.lng === "number" ? draft.mapLocation : null;
    setHasLocation(Boolean(loc));
    setDraftMapLocation(loc);
    return draft;
  }

  function openDeliverySheet() {
    const draft = syncLocationFromDraft();
    if (draft.fulfilment === "DELIVERY" || draft.fulfilment === "PICKUP") setFulfilment(draft.fulfilment);
    if (draft.deliveryMethod === "RIDER" || draft.deliveryMethod === "DRIVER") setDeliveryMethod(draft.deliveryMethod);
    setDeliverySheetOpen(true);
  }

  useEffect(() => {
    if (!showLocationPicker) return;
    const q = locationQuery.trim();
    if (q.length < 3) { setLocationResults([]); setLocationSearchLoading(false); setLocationSearchError(null); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setLocationSearchLoading(true);
        setLocationSearchError(null);
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=gh&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("Search unavailable");
        const rows = (await res.json()) as Array<any>;
        const mapped: LocationSearchResult[] = (Array.isArray(rows) ? rows : []).map((r) => {
          const lat = Number(r.lat); const lng = Number(r.lon);
          const a = r.address || {};
          const area = a.suburb || a.neighbourhood || a.hamlet || a.village || a.town || a.city_district || "";
          const addressLine = [a.road, a.house_number].filter(Boolean).join(" ") || r.display_name || "";
          return { placeId: String(r.place_id), displayName: String(r.display_name || ""), lat, lng, area: area || undefined, addressLine: addressLine || undefined };
        }).filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng) && r.displayName);
        setLocationResults(mapped);
      } catch (err) {
        if (controller.signal.aborted) return;
        setLocationSearchError("Could not load location suggestions.");
      } finally {
        if (!controller.signal.aborted) setLocationSearchLoading(false);
      }
    }, 350);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [locationQuery, showLocationPicker]);

  function selectSearchResult(result: LocationSearchResult) {
    setDraftMapLocation({ lat: result.lat, lng: result.lng, accuracy: null, source: "MAP", capturedAt: new Date().toISOString(), label: result.displayName });
    setLocationLabel(result.displayName);
    setLocStatus("ready");
    setLocError(null);
  }

  function useCurrentLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) { setLocStatus("error"); setLocError("Location services are not supported on this device."); return; }
    setLocStatus("loading"); setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setDraftMapLocation((prev) => ({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: typeof pos.coords.accuracy === "number" ? pos.coords.accuracy : null, source: "GPS", capturedAt: new Date(pos.timestamp || Date.now()).toISOString(), label: prev?.label ?? null })); setLocStatus("ready"); },
      () => { setLocStatus("error"); setLocError("We couldn't get your current location. Try search or map."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function onMapPick(point: { lat: number; lng: number }) {
    setDraftMapLocation((prev) => ({ lat: point.lat, lng: point.lng, accuracy: null, source: "MAP", capturedAt: new Date().toISOString(), label: prev?.label ?? null }));
    setLocStatus("ready"); setLocError(null);
  }

  function confirmLocation() {
    if (!draftMapLocation) return;
    const label = draftMapLocation.label || `${draftMapLocation.lat.toFixed(5)}, ${draftMapLocation.lng.toFixed(5)}`;
    const nextLoc = { ...draftMapLocation, label };
    writeDraft({ mapLocation: nextLoc, form: { ...(readDraft().form || {}), address: label } as any });
    setDraftMapLocation(nextLoc);
    setLocationLabel(label);
    setHasLocation(true);
    setShowLocationPicker(false);
  }

  async function openReview() {
    if (fulfilment === "DELIVERY" && (!hasLocation || isOutsideKumasi(locationLabel))) return;
    setSubmitError(null);
    writeDraft({ fulfilment, deliveryMethod });
    // use saved account details when available
    try {
      const data = await apiFetch<{ user: { fullName?: string | null; email?: string | null; phone?: string | null } }>("/auth/me");
      setCustomer({
        fullName: (data.user.fullName || "").trim() || "Customer",
        phone: (data.user.phone || "").trim(),
        email: (data.user.email || "").trim(),
      });
    } catch {
      const draft = readDraft() as any;
      const f = draft?.form || {};
      setCustomer({
        fullName: String(f.fullName || "Customer"),
        phone: String(f.phone || ""),
        email: String(f.email || ""),
      });
    }
    setDeliverySheetOpen(false);
    setShowReview(true);
  }

  async function placeOrder() {
    if (submitting) return;
    setSubmitError(null);
    if (items.length === 0) { setSubmitError("Your cart is empty."); return; }
    if (fulfilment === "DELIVERY" && (!hasLocation || !draftMapLocation || isOutsideKumasi(locationLabel))) { setSubmitError("Please select a valid delivery location in Kumasi."); return; }
    if (!paymentMethod) { setSubmitError("Please select a payment method."); return; }
    const c = customer || { fullName: "Customer", phone: "", email: "" };
    if (!c.phone && !c.email) { setSubmitError("Please sign in so we can confirm your order."); return; }

    setSubmitting(true);
    try {
      const payload = {
        customer: { fullName: c.fullName || "Customer", phone: c.phone || "", email: c.email || "" },
        fulfilmentType: fulfilment,
        delivery: fulfilment === "DELIVERY" ? {
          address: locationLabel || draftMapLocation?.label || "",
          region: "Kumasi",
          city: "",
          area: "",
          landmark: "",
          instructions: "",
          mapLocation: draftMapLocation ? { lat: draftMapLocation.lat, lng: draftMapLocation.lng, accuracy: draftMapLocation.accuracy, source: draftMapLocation.source, capturedAt: draftMapLocation.capturedAt, label: draftMapLocation.label || "" } : null,
        } : undefined,
        pickup: fulfilment === "PICKUP" ? { pickupTime: "" } : undefined,
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity, selectedOptionIds: item.selections.map((s) => s.optionId), specialInstructions: item.specialInstructions || "" })),
        promoCode: "",
      };
      const data = await apiFetch<{ order: { reference: string; payment: { reference: string } }; authorizationUrl: string | null }>("/orders/checkout", { method: "POST", body: JSON.stringify(payload) });
      clear();
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setShowReview(false);
      close();
      if (data.authorizationUrl) { window.location.href = data.authorizationUrl; return; }
      router.push(`/checkout/verify?reference=${encodeURIComponent(data.order.payment.reference)}`);
    } catch (err: any) {
      if (err?.status === 401) {
        setShowReview(false);
        setDeliverySheetOpen(false);
        close();
        router.push("/login?next=%2Fcart");
        return;
      }
      setSubmitError(err?.message || "Unable to start payment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function proceedFromDelivery() { void openReview(); }

  const deliveryFeeLabel = deliveryFeePesewas > 0 ? formatGhs(deliveryFeePesewas) : "Calculated at checkout";

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90]" initial={false}>
          <motion.button type="button" aria-label="Close cart" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 h-full w-full cursor-default bg-black/35" />
          <motion.aside role="dialog" aria-modal="true" aria-label="Cart" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-y-0 right-0 flex h-full w-full flex-col bg-white shadow-[-8px_0_30px_rgba(0,0,0,0.08)] sm:max-w-[430px]">
            <div className="flex items-center justify-between px-4 pb-3 pt-[calc(env(safe-area-inset-top,0px)+12px)] sm:px-5">
              <button ref={closeRef} type="button" onClick={close} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] hover:bg-black/[0.04]" aria-label="Close cart">
                <ArrowLeft size={22} />
              </button>
              <div className="flex items-center gap-1">
                <div className="relative inline-flex h-10 w-10 items-center justify-center text-[#080808]">
                  <ShoppingBag size={20} />
                  {count > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#668B53] px-1 text-[9px] font-bold text-white">{count}</span>}
                </div>
                <Link href="/menu" onClick={close} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] hover:bg-black/[0.04]" aria-label="Menu">
                  <Menu size={20} />
                </Link>
              </div>
            </div>

            <div className="px-4 sm:px-5">
              <div className="flex items-center justify-between gap-4 pb-4">
                <h2 className="text-[1.7rem] font-semibold tracking-[-0.02em] text-[#080808]">My Cart</h2>
                {items.length > 0 && (
                  <button type="button" onClick={() => { if (window.confirm("Clear all items from your cart?")) clear(); }} className="text-[14px] font-medium text-[#D93A2B]">Clear all</button>
                )}
              </div>
              <div className="h-px bg-black/10" />
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F5F2] text-[#080808]/45"><ShoppingBag size={22} /></div>
                <p className="mt-5 text-[20px] font-semibold text-[#080808]">Your cart is empty</p>
                <p className="mt-2 text-[14px] text-[#080808]/50">Add something you love from the menu.</p>
                <Link href="/menu" onClick={close} className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#080808] px-6 text-[14px] font-semibold text-white">Browse menu</Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 py-2 sm:px-5">
                  {items.map((item) => {
                    const q = byKey.get(item.key);
                    const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                    const original = q ? q.unitPricePesewas * q.quantity : cartItemLineTotal(item);
                    const discounted = q ? q.discountPesewas > 0 : false;
                    const customization = item.selections.map((s) => s.optionLabel).join(", ");
                    return (
                      <article key={item.key} className="flex items-start gap-4 border-b border-black/[0.08] py-5 last:border-b-0">
                        <div className="relative shrink-0">
                          <Link href={`/menu/${item.slug}`} onClick={close} className="relative block h-[96px] w-[96px] overflow-hidden rounded-lg bg-[#F5F5F2]">
                            <Image src={item.image || images.burger} alt={item.name} fill sizes="96px" className="object-cover" />
                          </Link>
                          <button type="button" onClick={() => removeItem(item.key)} className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#D93A2B] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" aria-label={`Remove ${item.name}`}>
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <div className="min-w-0 flex-1 pt-0.5">
                          <Link href={`/menu/${item.slug}`} onClick={close} className="block text-[15px] font-semibold leading-5 text-[#080808]">{item.name}</Link>
                          {customization && <p className="mt-1 text-[12px] leading-5 text-[#080808]/45">{customization}</p>}
                          <div className="mt-3">
                            {discounted && <span className="mr-2 text-[12px] text-[#080808]/35 line-through">{formatGhs(original)}</span>}
                            <span className="inline-flex rounded-md bg-[#FBEAE8] px-2.5 py-1 text-[13px] font-semibold text-[#D93A2B]">{formatGhs(line)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-center gap-2 pt-1">
                          <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#58B84A] text-white transition hover:bg-[#4aa83d]" aria-label="Increase quantity"><Plus size={15} strokeWidth={2.4} /></button>
                          <span className="min-w-[18px] text-center text-[15px] font-medium leading-none text-[#080808]" aria-live="polite">{item.quantity}</span>
                          <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#58B84A] bg-white text-[#58B84A] transition hover:bg-[#F3FAF0]" aria-label="Decrease quantity"><Minus size={15} strokeWidth={2.4} /></button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="rounded-t-[24px] border-t border-black/10 bg-white px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-5 sm:px-5">
                  <div className="space-y-2 text-[15px]">
                    <div className="flex items-center justify-between"><span className="text-[#080808]/80">SubTotal</span><span className="font-medium text-[#080808]">{formatGhs(subtotal)}</span></div>
                    {discountTotal > 0 && <div className="flex items-center justify-between text-[14px]"><span className="text-[#668B53]">Discount</span><span className="text-[#668B53]">-{formatGhs(discountTotal)}</span></div>}
                    <div className="flex items-center justify-between"><span className="font-semibold text-[#080808]">Total</span><span className="text-[18px] font-semibold text-[#080808]">{formatGhs(total)}</span></div>
                  </div>
                  <button type="button" onClick={openDeliverySheet} className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545]">Proceed to checkout</button>
                </div>
              </>
            )}

            {/* Delivery selection bottom sheet */}
            <AnimatePresence>
              {deliverySheetOpen && (
                <>
                  <motion.button type="button" aria-label="Close delivery options" onClick={() => setDeliverySheetOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/25" />
                  <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 700) setDeliverySheetOpen(false); }} className="absolute inset-x-0 bottom-0 z-10 max-h-[78%] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-3 shadow-[0_-16px_40px_rgba(0,0,0,0.12)]">
                    <div className="mx-auto mb-4 mt-1 h-1 w-10 rounded-full bg-black/15" />
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-[22px] font-semibold tracking-[-0.01em] text-[#080808]">Select delivery option</h3>
                      <button type="button" onClick={() => setDeliverySheetOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#080808]/55 hover:bg-black/[0.04]" aria-label="Close"><X size={20} /></button>
                    </div>

                    <div className="mt-5 space-y-4">
                      {fulfilment === "DELIVERY" && (
                        <div>
                          <button type="button" onClick={() => { setLocationQuery(locationLabel || ""); setLocationSearchTouched(false); setLocationResults([]); setLocationSearchError(null); setLocError(null); setShowLocationPicker(true); }} className="flex w-full items-start gap-3 text-left">
                            <MapPin size={18} className="mt-0.5 shrink-0 text-[#668B53]" />
                            <div className="min-w-0">
                              <p className="text-[14px] font-medium text-[#080808]">{locationLabel ? (locationLabel.length > 42 ? locationLabel.slice(0, 42).trim() + "..." : locationLabel) : "Select delivery location"}</p>
                              <p className="mt-1 text-[12px] text-[#080808]/45">{hasLocation ? "Tap to change location" : "Set your location to continue"}</p>
                            </div>
                          </button>
                          {hasLocation && isOutsideKumasi(locationLabel) && (
                            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800">This location appears to be outside our delivery area (Kumasi). Please choose a location within Kumasi.</p>
                          )}
                        </div>
                      )}

                      <div className="space-y-3 pt-1">
                        <button type="button" onClick={() => { setFulfilment("DELIVERY"); setDeliveryMethod("RIDER"); }} className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition ${fulfilment === "DELIVERY" ? "border-[#668B53] bg-[#F3F7F1]" : "border-black/10 bg-white"}`}>
                          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${fulfilment === "DELIVERY" ? "bg-[#668B53]/12 text-[#4E6E3E]" : "bg-[#F5F5F2] text-[#080808]/60"}`}><Bike size={20} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold text-[#080808]">Rider</span>
                            <span className="mt-0.5 block text-[12px] text-[#080808]/45">Delivery to your location</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[15px] font-semibold text-[#D93A2B]">{deliveryFeeLabel}</span>
                            <span className={`mt-2 ml-auto flex h-5 w-5 items-center justify-center rounded-full border ${fulfilment === "DELIVERY" ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{fulfilment === "DELIVERY" && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                          </span>
                        </button>

                        <button type="button" onClick={() => setFulfilment("PICKUP")} className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition ${fulfilment === "PICKUP" ? "border-[#668B53] bg-[#F3F7F1]" : "border-black/10 bg-white"}`}>
                          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${fulfilment === "PICKUP" ? "bg-[#668B53]/12 text-[#4E6E3E]" : "bg-[#F5F5F2] text-[#080808]/60"}`}><Store size={20} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold text-[#080808]">Pickup</span>
                            <span className="mt-0.5 block text-[12px] text-[#080808]/45">Collect your order</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[15px] font-semibold text-[#080808]">Free</span>
                            <span className={`mt-2 ml-auto flex h-5 w-5 items-center justify-center rounded-full border ${fulfilment === "PICKUP" ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{fulfilment === "PICKUP" && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                          </span>
                        </button>
                      </div>
                    </div>

                    <button type="button" onClick={proceedFromDelivery} disabled={fulfilment === "DELIVERY" && (!hasLocation || isOutsideKumasi(locationLabel))} className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545] disabled:cursor-not-allowed disabled:opacity-45">
                      Proceed
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Location picker overlay */}
            <AnimatePresence>
              {showLocationPicker && (
                <>
                  <motion.button type="button" aria-label="Close location picker" onClick={() => setShowLocationPicker(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 bg-black/25" />
                  <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 700) setShowLocationPicker(false); }} className="absolute inset-x-0 bottom-0 z-30 max-h-[85%] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-3 shadow-[0_-16px_40px_rgba(0,0,0,0.12)]">
                    <div className="mx-auto mb-4 mt-1 h-1 w-10 rounded-full bg-black/15" />
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-[22px] font-semibold tracking-[-0.01em] text-[#080808]">Select location</h3>
                      <button type="button" onClick={() => setShowLocationPicker(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#080808]/55 hover:bg-black/[0.04]" aria-label="Close"><X size={20} /></button>
                    </div>

                    <div className="mt-5 space-y-4">
                      <div className="relative">
                        <MapPin size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#080808]/35" />
                        <input type="text" value={locationQuery} onChange={(e) => { setLocationQuery(e.target.value); setLocationSearchTouched(true); }} placeholder="Search preferred location" className="h-12 w-full rounded-full border border-black/10 bg-white pl-11 pr-12 text-[14px] text-[#080808] outline-none placeholder:text-[#080808]/35 focus:border-[#668B53]" autoComplete="off" />
                        <button type="button" onClick={useCurrentLocation} className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#668B53] hover:bg-[#F5F5F2]" aria-label="Use current location">
                          {locStatus === "loading" ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={17} />}
                        </button>
                      </div>

                      {locationSearchTouched && locationQuery.trim().length >= 3 && (locationSearchError || locationResults.length > 0 || (!locationSearchLoading && locationResults.length === 0)) && (
                        <div className="overflow-hidden rounded-2xl border border-black/8 bg-white">
                          {locationSearchError ? <p className="px-4 py-3 text-[13px] text-amber-800">{locationSearchError}</p> : locationResults.length > 0 ? (
                            <ul className="max-h-52 overflow-y-auto py-1">
                              {locationResults.map((r) => (
                                <li key={r.placeId}>
                                  <button type="button" onClick={() => selectSearchResult(r)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#FAFAF8]">
                                    <MapPin size={15} className="mt-0.5 shrink-0 text-[#668B53]" />
                                    <span className="min-w-0">
                                      <span className="block text-[14px] text-[#080808]">{r.displayName.split(",").slice(0, 2).join(",")}</span>
                                      <span className="mt-0.5 block truncate text-[12px] text-[#080808]/45">{r.displayName}</span>
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : !locationSearchLoading ? <p className="px-4 py-3 text-[13px] text-[#080808]/55">No matching locations found.</p> : null}
                        </div>
                      )}

                      {locError && <p className="text-[13px] leading-6 text-amber-800">{locError}</p>}

                      {draftMapLocation && (
                        <div className="overflow-hidden rounded-2xl border border-black/8">
                          <DeliveryLocationMap value={{ lat: draftMapLocation.lat, lng: draftMapLocation.lng }} interactive={true} onChange={onMapPick} heightClassName="h-48" />
                        </div>
                      )}

                      {!draftMapLocation && (
                        <button type="button" onClick={() => { setDraftMapLocation({ lat: 6.6885, lng: -1.6244, accuracy: null, source: "MAP", capturedAt: new Date().toISOString(), label: null }); }} className="text-[13px] font-medium text-[#668B53] underline-offset-4 hover:underline">Choose on map</button>
                      )}

                      {draftMapLocation && <p className="text-[12px] text-[#080808]/50">{draftMapLocation.label || "Pin placed. Drag or tap map to adjust."}</p>}
                      {draftMapLocation && isOutsideKumasi(draftMapLocation.label) && (
                        <p className="rounded-xl bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800">This location appears to be outside our delivery area (Kumasi). Please select a location within Kumasi.</p>
                      )}
                    </div>

                    <button type="button" onClick={confirmLocation} disabled={!draftMapLocation || isOutsideKumasi(draftMapLocation.label)} className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545] disabled:cursor-not-allowed disabled:opacity-45">Confirm Location</button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Payment & Order Review overlay */}
            <AnimatePresence>
              {showReview && (
                <>
                  <motion.button type="button" aria-label="Close review" onClick={() => setShowReview(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 bg-black/25" />
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    drag="y"
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 0, bottom: 0.5 }}
                    onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 700) setShowReview(false); }}
                    className="absolute inset-x-0 bottom-0 top-3 z-30 flex flex-col rounded-t-[24px] bg-white sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0 sm:w-full sm:max-w-[430px] sm:rounded-none"
                  >
                    <div className="flex justify-center pb-1 pt-3 sm:hidden">
                      <div className="h-1 w-10 rounded-full bg-black/15" />
                    </div>
                    <div className="flex items-center justify-between px-4 pb-3 pt-1 sm:px-5 sm:pt-[calc(env(safe-area-inset-top,0px)+12px)]">
                      <button type="button" onClick={() => { setShowReview(false); setDeliverySheetOpen(true); }} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] hover:bg-black/[0.04]" aria-label="Back">
                        <ArrowLeft size={22} />
                      </button>
                      <h3 className="text-[17px] font-semibold text-[#080808]">Complete your order</h3>
                      <button type="button" onClick={() => setShowReview(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808]/55 hover:bg-black/[0.04]" aria-label="Close">
                        <X size={20} />
                      </button>
                    </div>
                    <div className="h-px bg-black/10" />

                    <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-5">
                      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40">Order review</p>
                      <div className="mt-3 divide-y divide-black/[0.08]">
                        {items.map((item) => {
                          const q = byKey.get(item.key);
                          const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                          const customization = item.selections.map((s) => s.optionLabel).join(", ");
                          return (
                            <div key={item.key} className="flex items-start gap-3 py-3">
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F5F5F2]">
                                <Image src={item.image || images.burger} alt={item.name} fill sizes="48px" className="object-cover" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[14px] font-medium text-[#080808]">{item.quantity}x {item.name}</p>
                                {customization && <p className="mt-0.5 text-[12px] text-[#080808]/45">{customization}</p>}
                              </div>
                              <p className="text-[14px] font-medium text-[#080808]">{formatGhs(line)}</p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 space-y-2 border-t border-black/10 pt-4 text-[14px]">
                        <div className="flex items-center justify-between"><span className="text-[#080808]/60">Subtotal</span><span>{formatGhs(subtotal)}</span></div>
                        {fulfilment === "DELIVERY" && <div className="flex items-center justify-between"><span className="text-[#080808]/60">Delivery fee</span><span>{deliveryFeeLabel}</span></div>}
                        {discountTotal > 0 && <div className="flex items-center justify-between text-[#668B53]"><span>Discount</span><span>-{formatGhs(discountTotal)}</span></div>}
                        <div className="flex items-center justify-between border-t border-black/10 pt-2 text-[15px] font-semibold"><span>Total</span><span>{formatGhs(total + (fulfilment === "DELIVERY" ? deliveryFeePesewas : 0))}</span></div>
                      </div>

                      <div className="mt-6">
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40">Delivery details</p>
                          <button type="button" onClick={() => { setShowReview(false); setDeliverySheetOpen(true); }} className="text-[13px] font-medium text-[#668B53] underline-offset-4 hover:underline">Change</button>
                        </div>
                        <div className="mt-3 space-y-1.5 text-[14px] text-[#080808]/75">
                          <p><span className="text-[#080808]/45">Method:</span> {fulfilment === "DELIVERY" ? "Rider delivery" : "Pickup"}</p>
                          <p><span className="text-[#080808]/45">{fulfilment === "DELIVERY" ? "Location:" : "Pickup:"}</span> {fulfilment === "DELIVERY" ? ((locationLabel && locationLabel.length > 48 ? locationLabel.slice(0,48).trim()+"..." : locationLabel) || "Not selected") : "Bijou Caffe"}</p>
                          {customer?.phone && <p><span className="text-[#080808]/45">Contact:</span> {customer.phone}</p>}
                        </div>
                        {fulfilment === "DELIVERY" && hasLocation && isOutsideKumasi(locationLabel) && (
                          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800">This location appears to be outside our delivery area (Kumasi).</p>
                        )}
                      </div>

                      <div className="mt-6">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40">Choose payment method</p>
                        <div className="mt-3">
                          <button type="button" onClick={() => setPaymentMethod("PAYSTACK")} className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition ${paymentMethod === "PAYSTACK" ? "border-[#668B53] bg-[#F3F7F1]" : "border-black/10 bg-white"}`}>
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#668B53]/12 text-[#4E6E3E]"><CreditCard size={18} /></span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[14px] font-semibold text-[#080808]">Pay with Paystack</span>
                              <span className="mt-0.5 block text-[12px] text-[#080808]/45">Mobile Money / Card</span>
                            </span>
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${paymentMethod === "PAYSTACK" ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{paymentMethod === "PAYSTACK" && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                          </button>
                        </div>
                      </div>

                      {submitError && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{submitError}</p>}
                    </div>

                    <div className="border-t border-black/10 bg-white px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-4 sm:px-5">
                      <div className="mb-3 flex items-center justify-between text-[14px]">
                        <span className="text-[#080808]/60">Total</span>
                        <span className="text-[18px] font-semibold text-[#080808]">{formatGhs(total + (fulfilment === "DELIVERY" ? deliveryFeePesewas : 0))}</span>
                      </div>
                      <button type="button" onClick={() => void placeOrder()} disabled={submitting || !paymentMethod || (fulfilment === "DELIVERY" && (!hasLocation || isOutsideKumasi(locationLabel)))} className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545] disabled:cursor-not-allowed disabled:opacity-45">
                        {submitting ? "Processing..." : "Continue to payment"}
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
