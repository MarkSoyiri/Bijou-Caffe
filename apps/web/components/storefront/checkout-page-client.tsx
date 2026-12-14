"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, CreditCard, Crosshair, Loader2, MapPin, MapPinned, Receipt, ShoppingBag, Store, Tag, Truck, X } from "lucide-react";
import { useCartStore, cartItemLineTotal } from "@/stores/cart-store";
import { formatGhs } from "@/lib/format";
import { apiFetch, ApiClientError } from "@/lib/api";
import { usePricingQuote } from "@/lib/use-pricing-quote";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Reveal } from "./reveal";

const DeliveryLocationMap = dynamic(() => import("@/components/ui/delivery-location-map").then((m) => m.DeliveryLocationMap), { ssr: false });

type Fulfilment = "DELIVERY" | "PICKUP";
type Step = 1 | 2 | 3 | 4;

const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Details" },
  { id: 2, label: "Fulfilment" },
  { id: 3, label: "Payment" },
  { id: 4, label: "Review" },
];

const CHECKOUT_DRAFT_KEY = "bijou-checkout-draft";
type DeliveryMapLocation = { lat: number; lng: number; accuracy: number | null; source: "GPS" | "MAP"; capturedAt: string | null; label?: string | null };
type LocationSearchResult = { placeId: string; displayName: string; lat: number; lng: number; area?: string; addressLine?: string };
type LocationMode = "GPS" | "MAP" | "MANUAL";
type CheckoutDraft = {
  fulfilment: Fulfilment;
  form: { fullName: string; phone: string; email: string; address: string; region: string; city: string; area: string; landmark: string; instructions: string; pickupTime: string };
  promoCode: string;
  step: Step;
  locationMode?: LocationMode;
  mapLocation?: DeliveryMapLocation | null;
};

export function CheckoutPageClient() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clear);
  const localSubtotal = useMemo(() => items.reduce((sum, item) => sum + cartItemLineTotal(item), 0), [items]);
  const { quote, byKey } = usePricingQuote(items);
  const subtotal = quote?.subtotalPesewas ?? localSubtotal;
  const discountTotal = quote?.discountTotalPesewas ?? 0;
  const total = quote?.totalPesewas ?? localSubtotal;

  useEffect(() => {
    apiFetch<any>("/settings/public")
      .then((d) => {
        const fee = d?.settings?.delivery?.baseFeePesewas ?? d?.delivery?.baseFeePesewas ?? d?.data?.settings?.delivery?.baseFeePesewas;
        if (typeof fee === "number" && Number.isFinite(fee)) setDeliveryFeePesewas(Math.max(0, fee));
      })
      .catch(() => {});
  }, []);

  const [step, setStep] = useState<Step>(1);
  const [completed, setCompleted] = useState<Record<Step, boolean>>({ 1: false, 2: false, 3: false, 4: false });
  const [fulfilment, setFulfilment] = useState<Fulfilment>("DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState<"PAYSTACK">("PAYSTACK");
  const [showSummary, setShowSummary] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    region: "Kumasi",
    city: "",
    area: "",
    landmark: "",
    instructions: "",
    pickupTime: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [redirectingToPayment, setRedirectingToPayment] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; name: string; discountPesewas: number; deliveryDiscountPesewas: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [locationMode, setLocationMode] = useState<LocationMode>("MANUAL");
  const [mapLocation, setMapLocation] = useState<DeliveryMapLocation | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [locError, setLocError] = useState<string | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [draftMapLocation, setDraftMapLocation] = useState<DeliveryMapLocation | null>(null);
  const [deliveryFeePesewas, setDeliveryFeePesewas] = useState<number | null>(null);
  const [estimate, setEstimate] = useState<{ label: string; prepLabel: string; totalMinutesMin: number; totalMinutesMax: number; deliveryMinutesMin: number | null; deliveryMinutesMax: number | null } | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<LocationSearchResult[]>([]);
  const [locationSearchLoading, setLocationSearchLoading] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState<string | null>(null);
  const [locationSearchTouched, setLocationSearchTouched] = useState(false);

  const deliveryFee = fulfilment === "DELIVERY" ? 0 : 0; // display only; server is authoritative
  const promoDiscount = appliedPromo?.discountPesewas ?? 0;
  const promoDeliveryDiscount = appliedPromo?.deliveryDiscountPesewas ?? 0;
  const displayTotal = Math.max(0, total - promoDiscount);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || items.length === 0) {
      setEstimate(null);
      return;
    }
    setEstimateLoading(true);
    apiFetch<{ estimate: any }>("/orders/checkout/estimate", {
      method: "POST",
      body: JSON.stringify({
        fulfilmentType: fulfilment,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      }),
    })
      .then((data) => {
        if (!cancelled) setEstimate((data as any)?.estimate ?? null);
      })
      .catch(() => {
        if (!cancelled) setEstimate(null);
      })
      .finally(() => {
        if (!cancelled) setEstimateLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, fulfilment, JSON.stringify(items.map((i) => [i.productId, i.quantity]))]);

  async function applyPromo(codeOverride?: string) {
    const code = String(codeOverride ?? promoCode).trim();
    if (!code) { setPromoError("Enter a promo code"); return; }
    setApplyingPromo(true); setPromoError(null);
    try {
      const data = await apiFetch<{ valid: boolean; promotion?: { name: string; code: string | null }; discountPesewas: number; deliveryDiscountPesewas: number; message: string }>("/promotions/validate", {
        method: "POST",
        body: JSON.stringify({
          code,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, selectedOptionIds: i.selections.map((s) => s.optionId) })),
          fulfilmentType: fulfilment,
        }),
      });
      if (!data.valid) { setAppliedPromo(null); setPromoError(data.message || "Promo code is invalid"); return; }
      setAppliedPromo({ code, name: data.promotion?.name || code, discountPesewas: data.discountPesewas, deliveryDiscountPesewas: data.deliveryDiscountPesewas });
      setPromoError(null);
    } catch (e: unknown) {
      setAppliedPromo(null); setPromoError(e instanceof Error ? e.message : "Failed to validate promo code");
    } finally { setApplyingPromo(false); }
  }

  function removePromo() { setAppliedPromo(null); setPromoCode(""); setPromoError(null); }

  useEffect(() => {
    // Revalidate applied promo when cart/fulfilment changes
    if (!appliedPromo?.code) return;
    void applyPromo(appliedPromo.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, fulfilment]);

  useEffect(() => {
    if (appliedPromo || promoCode.trim() || items.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch<{ promotions: Array<{ id: string; isAutomatic: boolean }> }>("/promotions/active");
        const auto = (data.promotions || []).filter((p) => p.isAutomatic);
        for (const p of auto) {
          const res = await apiFetch<{ valid: boolean; promotion?: { name: string; code: string | null }; discountPesewas: number; deliveryDiscountPesewas: number; message: string }>("/promotions/validate", {
            method: "POST",
            body: JSON.stringify({ promotionId: p.id, items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, selectedOptionIds: i.selections.map((s) => s.optionId) })), fulfilmentType: fulfilment }),
          });
          if (!cancelled && res.valid) {
            setAppliedPromo({ code: res.promotion?.code || `AUTO-${p.id.slice(-6)}`, name: res.promotion?.name || "Promotion", discountPesewas: res.discountPesewas, deliveryDiscountPesewas: res.deliveryDiscountPesewas });
            setPromoError(null);
            break;
          }
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, fulfilment, appliedPromo, promoCode]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<CheckoutDraft>;
      if (draft.form && typeof draft.form === "object") {
        setForm((current) => ({ ...current, ...draft.form }));
      }
      if (draft.fulfilment === "DELIVERY" || draft.fulfilment === "PICKUP") setFulfilment(draft.fulfilment);
      if (typeof draft.promoCode === "string") setPromoCode(draft.promoCode);
      if (draft.locationMode === "GPS" || draft.locationMode === "MAP" || draft.locationMode === "MANUAL") setLocationMode(draft.locationMode);
      if (draft.mapLocation && typeof draft.mapLocation.lat === "number" && typeof draft.mapLocation.lng === "number") {
        const label = typeof (draft.mapLocation as any).label === "string" ? (draft.mapLocation as any).label : null;
        setMapLocation({
          lat: draft.mapLocation.lat,
          lng: draft.mapLocation.lng,
          accuracy: typeof draft.mapLocation.accuracy === "number" ? draft.mapLocation.accuracy : null,
          source: draft.mapLocation.source === "MAP" ? "MAP" : "GPS",
          capturedAt: typeof draft.mapLocation.capturedAt === "string" ? draft.mapLocation.capturedAt : null,
          label,
        });
        if (label) setLocationQuery(String(label).split(",").slice(0, 2).join(", ").trim());
        setLocStatus("ready");
      }
      if (draft.step && [1,2,3,4].includes(draft.step)) {
        setStep(draft.step);
        setCompleted({ 1: draft.step > 1, 2: draft.step > 2, 3: draft.step > 3, 4: false });
      }
    } catch {}
  }, []);

  useEffect(() => {
    apiFetch<{ user: { fullName: string; email: string; phone: string | null } }>("/auth/me")
      .then((data) => {
        setIsAuthenticated(true);
        setForm((current) => ({
          ...current,
          fullName: current.fullName || data.user.fullName || "",
          email: current.email || data.user.email || "",
          phone: current.phone || data.user.phone || "",
        }));
      })
      .catch(() => setIsAuthenticated(false));
  }, []);

  useEffect(() => {
    try {
      const draft: CheckoutDraft = { fulfilment, form, promoCode, step, locationMode, mapLocation };
      localStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [fulfilment, form, promoCode, step, locationMode, mapLocation]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function clearDeliveryLocation() {
    setMapLocation(null);
    setDraftMapLocation(null);
    setLocStatus("idle");
    setLocError(null);
    setLocationResults([]);
    setLocationSearchError(null);
    setForm((prev) => ({ ...prev, address: "", area: "" }));
  }

  function openLocationModal() {
    setDraftMapLocation(mapLocation);
    setLocationMode(mapLocation?.source === "GPS" ? "GPS" : mapLocation ? "MAP" : "MANUAL");
    setLocStatus(mapLocation ? "ready" : "idle");
    setLocError(null);
    setLocationResults([]);
    setLocationSearchError(null);
    setLocationSearchTouched(false);
    setLocationQuery(mapLocation?.label ? String(mapLocation.label).split(",").slice(0, 2).join(", ").trim() : "");
    setShowLocationModal(true);
  }

  function confirmLocationSelection() {
    if (!draftMapLocation) return;
    setMapLocation(draftMapLocation);
    // Keep backend-compatible address fields in sync with the confirmed location.
    setForm((prev) => ({
      ...prev,
      address: (draftMapLocation.label || prev.address || `${draftMapLocation.lat.toFixed(5)}, ${draftMapLocation.lng.toFixed(5)}`).trim(),
      area: prev.area,
    }));
    setErrors((prev) => { const n = { ...prev }; delete n.address; delete n.location; return n; });
    setShowLocationModal(false);
  }

  function useCurrentLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocStatus("error");
      setLocError("Location services are not supported on this device/browser. You can still search or choose a location on the map.");
      return;
    }
    setLocationMode("GPS");
    setLocStatus("loading");
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraftMapLocation((prev) => ({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: typeof pos.coords.accuracy === "number" ? pos.coords.accuracy : null,
          source: "GPS",
          capturedAt: new Date(pos.timestamp || Date.now()).toISOString(),
          label: prev?.label ?? null,
        }));
        setLocStatus("ready");
        setLocError(null);
      },
      (err) => {
        setLocStatus("error");
        const message =
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. You can still search or choose a location on the map."
            : err.code === err.TIMEOUT
            ? "Getting your location took too long. Please try again, search, or choose on the map."
            : "We couldn't get your current location. Please try again, search, or choose on the map.";
        setLocError(message);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  function onMapPick(point: { lat: number; lng: number }) {
    setDraftMapLocation((prev) => ({
      lat: point.lat,
      lng: point.lng,
      accuracy: null,
      source: "MAP",
      capturedAt: new Date().toISOString(),
      label: prev?.label ?? null,
    }));
    setLocStatus("ready");
    setLocError(null);
  }

  useEffect(() => {
    if (!showLocationModal) return;
    const q = locationQuery.trim();
    if (q.length < 3) {
      setLocationResults([]);
      setLocationSearchLoading(false);
      setLocationSearchError(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLocationSearchLoading(true);
      setLocationSearchError(null);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=gh&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: controller.signal, headers: { "Accept": "application/json" } });
        if (!res.ok) throw new Error("Search unavailable");
        const rows = (await res.json()) as Array<any>;
        const mapped: LocationSearchResult[] = (Array.isArray(rows) ? rows : []).map((r) => {
          const a = r.address || {};
          const area = a.suburb || a.neighbourhood || a.city_district || a.quarter || a.hamlet || a.town || a.city || a.village || "";
          const road = a.road || a.pedestrian || a.footway || a.street || "";
          const house = a.house_number ? String(a.house_number) : "";
          const addressLine = [house, road].filter(Boolean).join(" ").trim();
          return {
            placeId: String(r.place_id ?? `${r.lat}-${r.lon}`),
            displayName: String(r.display_name || "").trim(),
            lat: Number(r.lat),
            lng: Number(r.lon),
            area: String(area || "").trim() || undefined,
            addressLine: addressLine || undefined,
          };
        }).filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng) && r.displayName);
        setLocationResults(mapped);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setLocationSearchError("Could not load location suggestions. You can still use the map or GPS.");
        setLocationResults([]);
      } finally {
        if (!controller.signal.aborted) setLocationSearchLoading(false);
      }
    }, 450);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [locationQuery, showLocationModal]);

  function selectSearchResult(result: LocationSearchResult) {
    setLocationMode("MAP");
    setDraftMapLocation({
      lat: result.lat,
      lng: result.lng,
      accuracy: null,
      source: "MAP",
      capturedAt: new Date().toISOString(),
      label: result.displayName,
    });
    setLocStatus("ready");
    setLocError(null);
    setLocationResults([]);
    setLocationSearchTouched(false);
    setLocationQuery(result.displayName.split(",").slice(0, 2).join(", ").trim() || result.displayName);
    // Prefill helpful fields without overwriting meaningful user input.
    setForm((prev) => ({
      ...prev,
      area: prev.area.trim() ? prev.area : (result.area || prev.area),
    }));
  }

  function validateStep(target: Step): Record<string, string> {
    const nextErrors: Record<string, string> = {};
    if (target === 1) {
      if (form.fullName.trim().length < 2) nextErrors.fullName = "Full name is required";
      if (!/^[+0-9\s()-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = "Valid phone number is required";
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Valid email required";
    }
    if (target === 2 && fulfilment === "DELIVERY") {
      if (!mapLocation || !Number.isFinite(mapLocation.lat) || !Number.isFinite(mapLocation.lng)) nextErrors.location = "Please select and confirm your delivery location";
      if (form.address.trim().length < 5) nextErrors.address = "Delivery location is required";
    }
    if (target === 3) {
      if (!paymentMethod) nextErrors.paymentMethod = "Please select a payment method";
    }
    return nextErrors;
  }

  function goNext() {
    const nextErrors = validateStep(step);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setCompleted((prev) => ({ ...prev, [step]: true }));
    setStep((s) => (Math.min(4, s + 1) as Step));
    setSubmitError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setStep((s) => (Math.max(1, s - 1) as Step));
    setSubmitError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goTo(target: Step) {
    if (target === step) return;
    if (target < step || completed[target] || completed[(target - 1) as Step]) {
      setStep(target);
      setSubmitError(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function placeOrder() {
    setSubmitError(null);
    // Validate all previous steps
    for (const s of [1, 2, 3] as Step[]) {
      const errs = validateStep(s);
      if (Object.keys(errs).length > 0) {
        setErrors(errs);
        setStep(s);
        return;
      }
    }
    if (items.length === 0) {
      setSubmitError("Your bag is empty. Add something before placing an order.");
      return;
    }
    if (!isAuthenticated) {
      setShowAuthPrompt(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
        },
        fulfilmentType: fulfilment,
        delivery:
          fulfilment === "DELIVERY"
            ? {
                address: form.address.trim(),
                region: "Kumasi",
                city: "",
                area: form.area.trim(),
                landmark: "",
                instructions: form.instructions.trim(),
                mapLocation: mapLocation
                  ? {
                      lat: mapLocation.lat,
                      lng: mapLocation.lng,
                      accuracy: mapLocation.accuracy,
                      source: mapLocation.source,
                      capturedAt: mapLocation.capturedAt,
                      label: mapLocation.label || "",
                    }
                  : null,
              }
            : undefined,
        pickup: fulfilment === "PICKUP" ? { pickupTime: form.pickupTime.trim() } : undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          selectedOptionIds: item.selections.map((s) => s.optionId),
          specialInstructions: item.specialInstructions || "",
        })),
        promoCode: appliedPromo?.code || "",
      };

      const data = await apiFetch<{ order: { reference: string; payment: { reference: string } }; authorizationUrl: string | null }>(
        "/orders/checkout",
        { method: "POST", body: JSON.stringify(payload) },
      );

      clearCart();
      try { localStorage.removeItem(CHECKOUT_DRAFT_KEY); } catch {}
      if (data.authorizationUrl) {
        setRedirectingToPayment(true);
        window.location.href = data.authorizationUrl;
        return;
      }
      setRedirectingToPayment(true);
      router.push(`/checkout/verify?reference=${encodeURIComponent(data.order.payment.reference)}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setIsAuthenticated(false);
        setShowAuthPrompt(true);
        return;
      }
      setSubmitError(err instanceof ApiClientError ? err.message : "Unable to start checkout. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`container-bijou pb-16 sm:pt-10 ${step === 4 ? "pt-4" : "pt-6"}`}>
      <Reveal>
        <Link href="/cart" className={`inline-flex items-center gap-2 text-[12px] font-semibold text-espresso/60 transition hover:text-forest ${step === 4 ? "hidden sm:inline-flex" : ""}`}>
          <ArrowLeft size={14} /> Back to your bag
        </Link>
        <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={`eyebrow ${step === 4 ? "hidden sm:inline-flex" : ""}`}>Checkout</p>
            <h1 className={`display-xl mt-3 text-balance text-ink ${step === 4 ? "hidden sm:block" : ""}`}>
              Complete <span className="italic-accent">your order.</span>
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-line bg-paper/60 px-4 py-2.5 sm:flex">
            <ShoppingBag size={15} className="text-forest" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso/60">
              {items.reduce((sum, item) => sum + item.quantity, 0)} items
            </span>
          </div>
        </div>
      </Reveal>

      <div className={`${step === 4 ? "mt-4" : "mt-6"} sm:mt-8`}>
        <StepIndicator current={step} completed={completed} onGoTo={goTo} />
      </div>

      <div className={`mt-6 grid gap-6 lg:items-start ${step === 4 ? "lg:grid-cols-1 lg:max-w-3xl lg:mx-auto" : "lg:grid-cols-[1fr_360px]"}`}> 
        <div className="space-y-4">
          {step === 1 && (
            <Reveal key="step1">
              <section className="surface p-5 sm:p-7">
                <StepHeader number={1} title="Your details" subtitle="We'll use this for order updates and delivery." />
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <Input label="Full name" name="fullName" value={form.fullName} onChange={(event) => set("fullName", event.target.value)} error={errors.fullName} required autoComplete="name" />
                  <Input label="Phone number" name="phone" value={form.phone} onChange={(event) => set("phone", event.target.value)} error={errors.phone} required autoComplete="tel" />
                  <div className="md:col-span-2">
                    <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={(event) => set("email", event.target.value)} error={errors.email} autoComplete="email" />
                  </div>
                </div>
                <StepActions onNext={goNext} nextLabel="Continue to fulfilment" />
              </section>
            </Reveal>
          )}

          {step === 2 && (
            <Reveal key="step2">
              <section className="surface p-5 sm:p-7">
                <StepHeader number={2} title="Delivery or pickup" subtitle="Choose how you'd like to receive your order." />
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {(["DELIVERY", "PICKUP"] as Fulfilment[]).map((option) => {
                    const active = fulfilment === option;
                    return (
                      <label
                        key={option}
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 transition ${
                          active ? "border-forest bg-leaf-pale/60" : "border-line bg-cream/25 hover:border-forest/20"
                        }`}
                      >
                        <input type="radio" name="fulfilment" className="h-4 w-4 accent-[#1F3A2C]" checked={active} onChange={() => { setFulfilment(option); setErrors((p) => { const n={...p}; delete n.address; return n; }); }} />
                        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${active ? "bg-forest text-cream-light" : "bg-paper text-forest"}`}>
                          {option === "DELIVERY" ? <Truck size={16} /> : <MapPin size={16} />}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-ink">{option === "DELIVERY" ? "Delivery" : "Pickup"}</span>
                          <span className="block text-[11px] text-espresso/55">{option === "DELIVERY" ? "To your door" : "Collect from the counter"}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                {fulfilment === "DELIVERY" && (
                  <div className="mt-5 space-y-5">
                    <div>
                      <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/70">Delivery location <span className="text-red-500">*</span></label>
                      <button
                        type="button"
                        onClick={openLocationModal}
                        className={`group flex w-full items-start gap-3 rounded-[1.25rem] border px-4 py-4 text-left transition sm:px-5 ${errors.location || errors.address ? "border-red-300 bg-red-50/30" : mapLocation ? "border-[#dce8d6] bg-[#f8fbf6] hover:border-forest/25" : "border-line bg-cream/20 hover:border-forest/25 hover:bg-white"}`}
                      >
                        <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${mapLocation ? "bg-forest text-cream-light" : "bg-white text-forest border border-line"}`}>
                          <MapPin size={18} />
                        </span>
                        <span className="min-w-0 flex-1">
                          {mapLocation ? (
                            <>
                              <span className="block text-sm font-semibold text-ink">{mapLocation.label ? mapLocation.label.split(",").slice(0, 2).join(", ").trim() : "Selected location"}</span>
                              <span className="mt-1 block truncate text-[12px] leading-5 text-espresso/60">{mapLocation.label || `${mapLocation.lat.toFixed(5)}, ${mapLocation.lng.toFixed(5)}`}</span>
                              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-espresso/45">
                                <Check size={12} className="text-[#5b8a42]" /> Pin confirmed{typeof mapLocation.accuracy === "number" ? ` Â· ~${Math.round(mapLocation.accuracy)}m accuracy` : ""}
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="block text-sm font-semibold text-ink">Select your delivery location</span>
                              <span className="mt-1 block text-[12px] leading-5 text-espresso/55">Search a place, use GPS, or drop a pin on the map.</span>
                            </>
                          )}
                        </span>
                        <span className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink group-hover:bg-cream">{mapLocation ? "Change" : "Select"}</span>
                      </button>
                      {(errors.location || errors.address) && <p className="mt-2 text-[12px] text-red-600">{errors.location || errors.address}</p>}
                      {mapLocation && (
                        <button type="button" onClick={clearDeliveryLocation} className="mt-2 text-[12px] font-medium text-espresso/50 underline underline-offset-2 hover:text-ink">Remove location</button>
                      )}
                    </div>
                  </div>
                )}

                {fulfilment === "PICKUP" && (
                  <div className="mt-5">
                    <Input label="Preferred pickup time (optional)" name="pickupTime" value={form.pickupTime} onChange={(event) => set("pickupTime", event.target.value)} placeholder="e.g. 2:30 PM" />
                  </div>
                )}

                <div className="mt-4">
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/70" htmlFor="instructions">
                    {fulfilment === "DELIVERY" ? "Delivery instructions (optional)" : "Notes (optional)"}
                  </label>
                  <textarea
                    id="instructions"
                    name="instructions"
                    value={form.instructions}
                    onChange={(event) => set("instructions", event.target.value)}
                    rows={3}
                    className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-forest/40 focus:ring-4 focus:ring-leaf/20"
                    placeholder={fulfilment === "DELIVERY" ? "Gate code, directions, or a note for the rider?" : "Anything we should know?"}
                  />
                </div>

                <StepActions onBack={goBack} onNext={goNext} nextLabel="Continue to payment" />
              </section>
            </Reveal>
          )}

          {step === 3 && (
            <Reveal key="step3">
              <section className="surface p-5 sm:p-7">
                <StepHeader number={3} title="Payment" subtitle="Secure payment via Paystack." />
                <div className="mt-6">
                  <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 transition ${paymentMethod === "PAYSTACK" ? "border-forest bg-leaf-pale/60" : "border-line bg-cream/25 hover:border-forest/20"}`}>
                    <input type="radio" name="paymentMethod" className="h-4 w-4 accent-[#1F3A2C]" checked={paymentMethod === "PAYSTACK"} onChange={() => setPaymentMethod("PAYSTACK")} />
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-cream-light">
                      <CreditCard size={16} />
                    </span>
                    <span className="text-sm font-semibold text-ink">Pay with Paystack</span>
                  </label>
                </div>
                {errors.paymentMethod && <p className="mt-2 text-sm text-red-600">{errors.paymentMethod}</p>}
                <StepActions onBack={goBack} onNext={goNext} nextLabel="Review order" />
              </section>
            </Reveal>
          )}

          {step === 4 && (
            <Reveal key="step4">
              <section className="surface p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-pale text-forest">
                    <ShoppingBag size={16} />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Final step</p>
                    <h2 className="font-display text-xl text-ink sm:text-3xl">Review your order</h2>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="divide-y divide-line/70">
                    {items.map((item) => {
                      const q = byKey.get(item.key);
                      const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                      const original = cartItemLineTotal(item);
                      const discounted = line < original;
                      return (
                        <div key={item.key} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] leading-5 text-ink sm:text-[15px]">
                              <span className="mr-2 inline-flex min-w-[1.75rem] items-center justify-center rounded-md bg-cream px-1.5 py-0.5 text-[11px] font-semibold text-espresso/70">
                                {item.quantity}x
                              </span>
                              <span className="font-medium">{item.name}</span>
                            </p>
                            {item.selections.length > 0 && (
                              <p className="mt-1 pl-[2.35rem] text-[12px] leading-4.5 text-espresso/50">
                                {item.selections.map((s) => s.optionLabel).join(", ")}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 pt-0.5 text-right">
                            {discounted && <p className="text-[11px] text-espresso/40 line-through">{formatGhs(original)}</p>}
                            <p className="text-[14px] font-semibold text-ink sm:text-[15px]">{formatGhs(line)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-5 rounded-[1.25rem] border border-line/70 bg-paper/40 px-4 py-4 sm:px-5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">
                      <Tag size={14} className="text-forest" />
                      <span>Promo code</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="Enter code" className="h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-forest/40" />
                      {appliedPromo ? (
                        <Button type="button" variant="outline" onClick={removePromo} className="h-11 shrink-0">Remove</Button>
                      ) : (
                        <Button type="button" variant="outline" onClick={() => void applyPromo()} disabled={applyingPromo} className="h-11 shrink-0">{applyingPromo ? "..." : "Apply"}</Button>
                      )}
                    </div>
                    {appliedPromo && <p className="mt-2 text-xs font-medium text-accent">{appliedPromo.name} applied.</p>}
                    {promoError && <p className="mt-2 text-xs text-red-600">{promoError}</p>}
                  </div>

                  <div className="mt-4 rounded-[1.25rem] bg-cream/35 px-4 py-4 sm:px-5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">
                      <Receipt size={14} className="text-forest" />
                      <span>Price breakdown</span>
                    </div>
                    <div className="mt-3 space-y-2 text-[13px] sm:text-sm">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-espresso/60">Original subtotal</span>
                        <span className="font-medium text-ink">{formatGhs(subtotal)}</span>
                      </div>
                      {discountTotal > 0 && (
                        <div className="flex items-center justify-between gap-4 text-accent">
                          <span className="inline-flex items-center gap-1.5"><Tag size={13} /> Event discount</span>
                          <span className="font-medium">-{formatGhs(discountTotal)}</span>
                        </div>
                      )}
                      {promoDiscount > 0 && (
                        <div className="flex items-center justify-between gap-4 text-accent">
                          <span className="inline-flex items-center gap-1.5"><Tag size={13} /> Promotion discount</span>
                          <span className="font-medium">-{formatGhs(promoDiscount)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5 text-espresso/60">
                          {fulfilment === "DELIVERY" ? <Truck size={13} /> : <Store size={13} />}
                          {fulfilment === "DELIVERY" ? "Delivery fee" : "Pickup"}
                        </span>
                        <span className={`text-right ${fulfilment === "DELIVERY" ? "font-medium text-ink" : "font-medium text-ink"}`}>
                          {fulfilment === "DELIVERY"
                            ? (promoDeliveryDiscount > 0
                                ? (Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount) === 0 ? "Free with promotion" : formatGhs(Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount)))
                                : (typeof deliveryFeePesewas === "number" ? formatGhs(deliveryFeePesewas) : "Calculated at checkout"))
                            : "Free"}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-4 border-t border-line/80 pt-3">
                        <span className="font-display text-lg text-ink sm:text-xl">Total</span>
                        <span className="font-display text-2xl font-semibold text-forest sm:text-[1.75rem]">{formatGhs(displayTotal + (fulfilment === "DELIVERY" ? Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount) : 0))}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {fulfilment === "DELIVERY" && (
                  <div className="mt-5 rounded-[1.25rem] border border-line/70 bg-paper/40 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/45">Delivery location</p>
                        <p className="mt-2 text-sm font-medium text-ink">{form.address || "No address provided"}</p>
                        <p className="mt-1 text-[12px] text-espresso/55">
                          {[form.area, "Kumasi"].filter(Boolean).join(", ")}
                        </p>
                        {form.instructions.trim() ? <p className="mt-2 text-[12px] leading-5 text-espresso/60"><span className="font-medium text-espresso/75">Instructions:</span> {form.instructions}</p> : null}
                      </div>
                      <button type="button" onClick={() => goTo(2)} className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-espresso/70 hover:bg-cream">Edit</button>
                    </div>

                    <div className="mt-4 border-t border-line/60 pt-3">
                      {mapLocation ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf7e8] text-[#4f7a3a] ring-1 ring-[#7ACD5D]/20">
                              <MapPin size={14} />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-[13px] font-semibold text-ink">GPS location added</p>
                                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#7ACD5D]" aria-hidden="true" />
                              </div>
                              <p className="mt-0.5 text-[12px] text-espresso/55">Exact delivery location shared</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 pl-9 sm:pl-0">
                            <button type="button" onClick={() => { goTo(2); setShowLocationModal(true); }} className="text-[12px] font-semibold text-forest underline underline-offset-2 hover:text-forest-deep">Change location</button>
                            <button type="button" onClick={clearDeliveryLocation} className="text-[12px] font-semibold text-espresso/50 hover:text-ink">Remove</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[12px] text-espresso/55">No GPS pin added (optional).</p>
                          <button type="button" onClick={() => { goTo(2); setShowLocationModal(true); }} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest underline underline-offset-2 hover:text-forest-deep">
                            <MapPin size={13} /> Add delivery location
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(estimate || estimateLoading) && (
                  <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[#f7faf4] px-3.5 py-2.5 text-[12px] text-espresso/70 ring-1 ring-[#dcebd2]">
                    <Clock3 size={14} className="text-forest" />
                    {estimateLoading && !estimate ? (
                      <span>Calculating estimate...</span>
                    ) : estimate ? (
                      <span>
                        {fulfilment === "DELIVERY" ? "Estimated delivery: " : "Estimated ready: "}
                        <span className="font-semibold text-ink">{fulfilment === "DELIVERY" ? estimate.label : estimate.prepLabel}</span>
                      </span>
                    ) : null}
                  </div>
                )}

                {submitError && (
                  <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
                    {submitError}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse sm:items-center">
                  <Button onClick={placeOrder} size="lg" disabled={items.length === 0 || submitting} className="h-12 w-full justify-center px-6 text-[14px] sm:h-12 sm:w-auto sm:min-w-[240px]">
                    {submitting ? <><Loader2 size={16} className="animate-spin" /> Processing...</> : <>Place Order <ArrowRight size={16} /></>}
                  </Button>
                  <Button variant="outline" onClick={goBack} disabled={submitting} className="h-12 w-full justify-center sm:w-auto">
                    <ArrowLeft size={15} /> Back
                  </Button>
                </div>
                {items.length === 0 && !redirectingToPayment && (
                  <p className="mt-3 text-sm text-espresso/60">
                    Your bag is empty. <Link href="/menu" className="font-semibold text-forest underline">Add something first</Link>.
                  </p>
                )}
                {redirectingToPayment && (
                  <p className="mt-3 text-sm text-espresso/70" role="status" aria-live="polite">
                    Redirecting to secure payment...
                  </p>
                )}
              </section>
            </Reveal>
          )}

          {submitError && step !== 4 && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
              {submitError}
            </div>
          )}
        </div>

        <aside className={`lg:sticky lg:top-28 ${step === 4 ? "hidden" : ""}`}>
          <div className="surface p-5 sm:p-6">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 text-left lg:cursor-default"
              onClick={() => setShowSummary((v) => !v)}
              aria-expanded={showSummary}
            >
              <div>
                <p className="eyebrow">Order total</p>
                <p className="mt-1 font-display text-2xl text-forest">{formatGhs(total)}</p>
              </div>
              <span className="flex items-center gap-2 text-[11px] font-semibold text-espresso/55 lg:hidden">
                {showSummary ? "Hide" : "Details"}
                <ChevronDown size={15} className={`transition-transform ${showSummary ? "rotate-180" : ""}`} />
              </span>
            </button>

            <div className={`${showSummary ? "mt-4 block" : "hidden"} lg:mt-4 lg:block`}>
              <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1">
                {items.length === 0 ? (
                  <p className="rounded-2xl bg-cream/50 p-4 text-sm text-espresso/60">Nothing in your bag yet.</p>
                ) : (
                  items.map((item) => {
                    const q = byKey.get(item.key);
                    const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                    return (
                      <div key={item.key} className="flex items-start justify-between gap-3 text-sm">
                        <span className="min-w-0 text-espresso/70">
                          <span className="font-semibold text-ink">{item.quantity}x</span> {item.name}
                        </span>
                        <span className="shrink-0 font-medium text-ink">{formatGhs(line)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex items-center justify-between"><span className="text-espresso/65">Subtotal</span><span className="font-medium text-ink">{formatGhs(subtotal)}</span></div>
                {discountTotal > 0 && <div className="flex items-center justify-between text-accent"><span>Event discount</span><span>-{formatGhs(discountTotal)}</span></div>}
                {promoDiscount > 0 && <div className="flex items-center justify-between text-accent"><span>Promotion</span><span>-{formatGhs(promoDiscount)}</span></div>}
                <div className="flex items-center justify-between">
                  <span className="text-espresso/65">{fulfilment === "DELIVERY" ? "Delivery fee" : "Pickup"}</span>
                  <span className={fulfilment === "DELIVERY" ? "font-medium text-ink" : "text-[12px] text-espresso/45"}>{fulfilment === "DELIVERY" ? (promoDeliveryDiscount > 0 ? (Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount) === 0 ? "Free with promotion" : formatGhs(Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount))) : (typeof deliveryFeePesewas === "number" ? formatGhs(deliveryFeePesewas) : "Calculated at checkout")) : "Pickup - free"}</span>
                </div>
                <div className="flex items-center justify-between border-t border-line/70 pt-2 font-semibold text-ink"><span>Total</span><span>{formatGhs(displayTotal + (fulfilment === "DELIVERY" ? Math.max(0, (deliveryFeePesewas ?? 0) - promoDeliveryDiscount) : 0))}</span></div>
              </div>
            </div>


          </div>
        </aside>
      </div>

      {showLocationModal && (
        <div className="fixed inset-0 z-[12000] flex items-end justify-center bg-black/45 px-0 py-0 sm:items-center sm:px-4 sm:py-6" role="dialog" aria-modal="true" aria-label="Choose delivery location" onClick={() => setShowLocationModal(false)}>
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-[1.75rem] border border-line bg-paper shadow-[0_30px_90px_-30px_rgba(0,0,0,0.5)] sm:max-w-2xl sm:rounded-[2rem]" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line/70 bg-paper/95 px-5 py-4 backdrop-blur sm:px-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Delivery location</p>
                <h2 className="mt-2 font-display text-3xl text-ink">Choose delivery location</h2>
                <p className="mt-1 text-[13px] leading-6 text-espresso/60">How would you like to share your location?</p>
              </div>
              <button type="button" onClick={() => setShowLocationModal(false)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-espresso/70 hover:bg-cream" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 px-5 py-5 sm:px-6">
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/50" htmlFor="location-search">Search for your location</label>
                <div className="relative">
                  <MapPin size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-espresso/40" />
                  <input
                    id="location-search"
                    type="text"
                    value={locationQuery}
                    onChange={(e) => { setLocationQuery(e.target.value); setLocationSearchTouched(true); }}
                    placeholder="Search your area, street, landmark or building..."
                    className="h-12 w-full rounded-2xl border border-line bg-white pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-forest/40 focus:ring-4 focus:ring-leaf/20"
                    autoComplete="off"
                  />
                  {locationSearchLoading && <Loader2 size={15} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-forest" />}
                </div>
                {locationSearchTouched && locationQuery.trim().length >= 3 && (locationSearchError || locationResults.length > 0 || (!locationSearchLoading && locationResults.length === 0)) && (
                  <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                    {locationSearchError ? (
                      <p className="px-4 py-3 text-[12px] text-amber-800">{locationSearchError}</p>
                    ) : locationResults.length > 0 ? (
                      <ul className="max-h-56 overflow-y-auto py-1">
                        {locationResults.map((r) => (
                          <li key={r.placeId}>
                            <button
                              type="button"
                              onClick={() => selectSearchResult(r)}
                              className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-cream/50"
                            >
                              <MapPin size={14} className="mt-0.5 shrink-0 text-forest" />
                              <span className="min-w-0">
                                <span className="block text-[13px] font-medium text-ink">{r.displayName.split(",").slice(0, 2).join(",")}</span>
                                <span className="mt-0.5 block truncate text-[11px] text-espresso/55">{r.displayName}</span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : !locationSearchLoading ? (
                      <p className="px-4 py-3 text-[12px] text-espresso/55">No matching locations found in Ghana. Try a nearby landmark, area name, or place the pin on the map.</p>
                    ) : null}
                  </div>
                )}
                {locationQuery.trim().length > 0 && locationQuery.trim().length < 3 && (
                  <p className="mt-2 text-[11px] text-espresso/45">Type at least 3 characters to search.</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={useCurrentLocation} className={`rounded-2xl border p-4 text-left transition ${locationMode === "GPS" ? "border-forest bg-leaf-pale/60" : "border-line bg-white hover:border-forest/25"}`}>
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${locationMode === "GPS" ? "bg-forest text-cream-light" : "bg-cream text-forest"}`}><Crosshair size={18} /></span>
                  <p className="mt-3 text-sm font-semibold text-ink">Use My Current Location</p>
                  <p className="mt-1 text-[12px] leading-5 text-espresso/55">Use your device GPS to detect where you are now.</p>
                </button>
                <button type="button" onClick={() => { setLocationMode("MAP"); setLocError(null); if (!draftMapLocation) setLocStatus("idle"); }} className={`rounded-2xl border p-4 text-left transition ${locationMode === "MAP" ? "border-forest bg-leaf-pale/60" : "border-line bg-white hover:border-forest/25"}`}>
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${locationMode === "MAP" ? "bg-forest text-cream-light" : "bg-cream text-forest"}`}><MapPinned size={18} /></span>
                  <p className="mt-3 text-sm font-semibold text-ink">Choose on Map</p>
                  <p className="mt-1 text-[12px] leading-5 text-espresso/55">Drop or drag a pin to your exact delivery spot.</p>
                </button>
              </div>

              {locStatus === "loading" && (
                <div className="flex items-center gap-2 rounded-2xl bg-cream/50 px-4 py-3 text-sm text-espresso/70">
                  <Loader2 size={15} className="animate-spin text-forest" /> Getting your current location...
                </div>
              )}

              {locError && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[13px] leading-6 text-amber-900">
                  <p>{locError}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={useCurrentLocation} className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-50">Try GPS again</button>
                    <button type="button" onClick={() => { setLocationMode("MAP"); setLocError(null); }} className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-50">Choose on map</button>
                  </div>
                </div>
              )}

              {draftMapLocation && (
                <div className="rounded-2xl border border-[#dce8d6] bg-[#f6faf4] px-4 py-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7ACD5D]/20 text-[#4f7a3a]"><Check size={12} strokeWidth={2.5} /></span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#3f6a33]">Location selected</p>
                      {draftMapLocation.label ? <p className="mt-1 text-[12px] leading-5 text-espresso/75">{draftMapLocation.label}</p> : null}
                      <p className="mt-1 text-[11px] text-espresso/55">
                        {draftMapLocation.lat.toFixed(5)}, {draftMapLocation.lng.toFixed(5)}
                        {typeof draftMapLocation.accuracy === "number" ? ` \u00b7 Accuracy ~${Math.round(draftMapLocation.accuracy)}m` : ""}
                        {draftMapLocation.source === "MAP" ? " \u00b7 Pinned on map" : " \u00b7 From your device"}
                      </p>
                      <p className="mt-1 text-[11px] text-espresso/45">Drag the pin or tap the map to fine-tune the exact spot before confirming.</p>
                    </div>
                  </div>
                </div>
              )}

              {(locationMode === "MAP" || (draftMapLocation && locationMode !== "MANUAL")) && (
                <div>
                  <DeliveryLocationMap
                    value={draftMapLocation ? { lat: draftMapLocation.lat, lng: draftMapLocation.lng } : null}
                    interactive={locationMode === "MAP" || locationMode === "GPS"}
                    onChange={onMapPick}
                    heightClassName="h-56 sm:h-72"
                  />
                  {locationMode === "MAP" && !draftMapLocation && (
                    <p className="mt-2 text-[12px] text-espresso/55">Tap the map to place a pin, then confirm your location.</p>
                  )}
                  {locationMode === "MAP" && draftMapLocation && (
                    <p className="mt-2 text-[12px] text-espresso/55">Pin placed. Drag it or tap another spot to adjust.</p>
                  )}
                  {locationMode === "GPS" && draftMapLocation && (
                    <p className="mt-2 text-[12px] text-espresso/55">Detected location shown on the map. You can switch to "Choose on Map" to adjust it.</p>
                  )}
                </div>
              )}

              {locationMode === "MANUAL" && !draftMapLocation && (
                <p className="text-[12px] leading-6 text-espresso/55">No location selected yet. Search, use GPS, or choose on the map.</p>
              )}
            </div>

            <div className="border-t border-line/70 bg-paper px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" onClick={() => { setDraftMapLocation(null); setLocStatus("idle"); setLocError(null); }} className="text-left text-[12px] font-semibold text-espresso/55 underline underline-offset-2 hover:text-ink">
                  Remove selected location
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowLocationModal(false)} className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-cream">Cancel</button>
                  <button type="button" onClick={confirmLocationSelection} disabled={!draftMapLocation || !Number.isFinite(draftMapLocation.lat) || !Number.isFinite(draftMapLocation.lng)} className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream-light hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-45">Confirm location</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAuthPrompt && (
        <div className="fixed inset-0 z-[12000] flex items-center justify-center bg-black/45 px-4 py-6" role="dialog" aria-modal="true" aria-label="Login to continue">
          <div className="w-full max-w-md rounded-[2rem] border border-line bg-paper p-6 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.45)] sm:p-7">
            <p className="eyebrow">Account required</p>
            <h2 className="mt-3 font-display text-3xl text-ink sm:text-4xl">Login to Continue</h2>
            <p className="mt-3 text-sm leading-7 text-espresso/70">
              Please log in or create an account to place your order and complete your payment.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/login?next=%2Fcheckout"
                className="inline-flex items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep"
              >
                Log In
              </Link>
              <Link
                href="/register?next=%2Fcheckout"
                className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                Create Account
              </Link>
              <button
                type="button"
                onClick={() => setShowAuthPrompt(false)}
                className="mt-1 text-sm font-medium text-espresso/60 transition hover:text-ink"
              >
                Continue shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepIndicator({ current, completed, onGoTo }: { current: Step; completed: Record<Step, boolean>; onGoTo: (s: Step) => void }) {
  return (
    <nav aria-label="Checkout progress">
      <ol className="flex items-start">
        {STEPS.map((s, idx) => {
          const isCurrent = current === s.id;
          const isDone = completed[s.id] && !isCurrent;
          const canClick = isDone || isCurrent || completed[(s.id - 1) as Step] || s.id < current;
          const isLast = idx === STEPS.length - 1;
          return (
            <li key={s.id} className={`flex min-w-0 items-start ${isLast ? "" : "flex-1"}`}>
              <div className="flex min-w-0 flex-col items-center sm:flex-row sm:items-center sm:gap-2">
                <button
                  type="button"
                  onClick={() => canClick && onGoTo(s.id)}
                  disabled={!canClick}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition sm:h-9 sm:w-9 ${
                    isCurrent
                      ? "border-forest bg-forest text-cream-light"
                      : isDone
                        ? "border-forest/20 bg-leaf-pale text-forest"
                        : "border-line bg-paper text-espresso/40"
                  } ${canClick ? "cursor-pointer" : "cursor-default"}`}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Step ${s.id}: ${s.label}`}
                >
                  {isDone ? <Check size={14} strokeWidth={2.5} /> : s.id}
                </button>
                <span
                  className={`mt-1.5 max-w-[4.5rem] text-center text-[9px] font-semibold uppercase leading-tight tracking-[0.08em] sm:mt-0 sm:max-w-none sm:text-left sm:text-[11px] sm:tracking-[0.14em] ${
                    isCurrent ? "text-forest" : isDone ? "text-ink/75" : "text-espresso/40"
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {!isLast && (
                <div className="mt-4 flex-1 px-1 sm:mt-[1.125rem] sm:px-3" aria-hidden="true">
                  <div className={`h-px w-full rounded-full ${isDone ? "bg-forest/35" : "bg-line"}`} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepHeader({ number, title, subtitle }: { number: number; title: string; subtitle: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-cream-light">{`0${number}`}</span>
      <div>
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{title}</h2>
        <p className="mt-1 text-[13px] leading-6 text-espresso/60">{subtitle}</p>
      </div>
    </div>
  );
}

function StepActions({ onBack, onNext, nextLabel, nextDisabled }: { onBack?: () => void; onNext: () => void; nextLabel: string; nextDisabled?: boolean }) {
  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse sm:items-center">
      <Button onClick={onNext} size="lg" disabled={nextDisabled} className="w-full sm:w-auto sm:min-w-[200px]">
        {nextLabel} <ArrowRight size={15} />
      </Button>
      {onBack && (
        <Button variant="outline" onClick={onBack} className="w-full sm:w-auto">
          <ArrowLeft size={15} /> Back
        </Button>
      )}
    </div>
  );
}
