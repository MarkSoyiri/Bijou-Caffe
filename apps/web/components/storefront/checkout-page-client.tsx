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
type Step = 1 | 2 | 3;

const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Details" },
  { id: 2, label: "Fulfilment" },
  { id: 3, label: "Review" },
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
  const [completed, setCompleted] = useState<Record<Step, boolean>>({ 1: false, 2: false, 3: false });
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
  const [editingDetails, setEditingDetails] = useState(false);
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
      if (draft.step && [1,2,3,4].includes(draft.step as any)) {
        const s = (draft.step as any) === 4 ? 3 : (draft.step as any);
        const stepNum = (s === 1 || s === 2 || s === 3 ? s : 1) as 1|2|3;
        setStep(stepNum);
        setCompleted({ 1: stepNum > 1, 2: stepNum > 2, 3: false });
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
    if (fulfilment === "PICKUP") {
      setErrors((prev) => { const n = { ...prev }; delete n.address; delete n.location; return n; });
      setShowLocationModal(false);
      return;
    }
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

  const stepTitle = step === 1 ? "Your details" : step === 2 ? "Fulfilment" : "Review order";
  const canConfirmLocation = fulfilment === "PICKUP" || Boolean(draftMapLocation && Number.isFinite(draftMapLocation.lat) && Number.isFinite(draftMapLocation.lng));

  return (
    <div className="min-h-screen bg-white text-[#080808]">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-28 pt-3 sm:px-6">
        <div className="flex items-center justify-between gap-4 py-2">
          <Link href="/cart" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808] hover:bg-black/[0.04]" aria-label="Back to cart">
            <ArrowLeft size={20} />
          </Link>
          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#080808]/40">Checkout</p>
          </div>
          <Link href="/cart" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[#080808]" aria-label="Cart">
            <ShoppingBag size={20} />
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#668B53] px-1 text-[9px] font-bold text-white">{items.reduce((sum, item) => sum + item.quantity, 0)}</span>
          </Link>
        </div>

        <div className="mt-2">
          <h1 className="text-[1.8rem] font-black uppercase leading-[0.95] tracking-[-0.03em] text-[#080808] sm:text-[2.8rem]">
            Complete <span className="font-display font-normal normal-case italic tracking-[-0.01em]">your order.</span>
          </h1>
        </div>

        <div className="mt-6">
          <ol className="flex items-center">
            {STEPS.map((s, idx) => {
              const isCurrent = step === s.id;
              const isDone = completed[s.id] && !isCurrent;
              const canClick = isDone || isCurrent || s.id < step;
              const isLast = idx === STEPS.length - 1;
              return (
                <li key={s.id} className={`flex items-center ${isLast ? "" : "flex-1"}`}>
                  <button type="button" onClick={() => canClick && goTo(s.id)} className="flex items-center gap-2.5" aria-current={isCurrent ? "step" : undefined}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold ${isCurrent ? "border-[#668B53] bg-[#668B53] text-[#080808]" : isDone ? "border-[#7ACD5D]/40 bg-[#F3FAF0] text-[#4f7a3a]" : "border-black/15 bg-white text-[#080808]/35"}`}>
                      {isDone ? <Check size={14} strokeWidth={2.2} /> : s.id}
                    </span>
                    <span className={`text-[12px] font-medium ${isCurrent ? "text-[#080808]" : isDone ? "text-[#080808]/70" : "text-[#080808]/35"}`}>{s.label}</span>
                  </button>
                  {!isLast && <div className={`mx-3 h-px flex-1 ${isDone ? "bg-[#7ACD5D]/60" : "bg-black/10"}`} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-8 flex-1">
          <p className="text-[12px] font-semibold tracking-[0.12em] text-[#080808]/35">0{step}</p>
          <h2 className="mt-2 text-[1.45rem] font-semibold tracking-[-0.02em] text-[#080808] sm:text-[1.7rem]">{stepTitle}</h2>
          <p className="mt-2 text-[14px] leading-6 text-[#080808]/55">
            {step === 1 ? "We'll use your account details where available." : step === 2 ? "Choose delivery or pickup, then confirm the details." : "Check everything before you pay."}
          </p>

          {step === 1 && (
            <div className="mt-6">
              {isAuthenticated && !editingDetails && form.fullName.trim() && form.phone.trim() ? (
                <div className="border-b border-black/10 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-[#080808]">{form.fullName}</p>
                      <p className="mt-1 text-[14px] text-[#080808]/60">{form.phone}</p>
                      {form.email ? <p className="mt-0.5 text-[14px] text-[#080808]/50">{form.email}</p> : null}
                    </div>
                    <button type="button" onClick={() => setEditingDetails(true)} className="shrink-0 text-[13px] font-medium text-[#668B53] underline-offset-4 hover:underline">Change</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Input label="Full name" name="fullName" value={form.fullName} onChange={(event) => set("fullName", event.target.value)} error={errors.fullName} required autoComplete="name" />
                  <Input label="Phone number" name="phone" value={form.phone} onChange={(event) => set("phone", event.target.value)} error={errors.phone} required autoComplete="tel" />
                  <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={(event) => set("email", event.target.value)} error={errors.email} autoComplete="email" />
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="mt-6">
              <div className="border-t border-black/10">
                {(["DELIVERY", "PICKUP"] as Fulfilment[]).map((option) => {
                  const active = fulfilment === option;
                  return (
                    <label key={option} className="flex cursor-pointer items-center gap-4 border-b border-black/10 py-4">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-[#668B53]/12 text-[#4E6E3E]" : "bg-[#F5F5F2] text-[#080808]/55"}`}>
                        {option === "DELIVERY" ? <Truck size={18} /> : <MapPin size={18} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium text-[#080808]">{option === "DELIVERY" ? "Delivery" : "Pickup"}</span>
                        <span className="block text-[12px] text-[#080808]/45">{option === "DELIVERY" ? "To your door" : "Collect from the counter"}</span>
                      </span>
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${active ? "border-[#668B53] bg-[#668B53]" : "border-black/20 bg-white"}`}>{active && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                      <input type="radio" name="fulfilment" className="sr-only" checked={active} onChange={() => { setFulfilment(option); setErrors((p) => { const n={...p}; delete n.address; delete n.location; return n; }); }} />
                    </label>
                  );
                })}
              </div>

              {fulfilment === "DELIVERY" ? (
                <div className="mt-6 space-y-5">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40">Delivery location</p>
                    <button type="button" onClick={openLocationModal} className={`mt-3 flex w-full items-start gap-3 border-b pb-4 text-left ${errors.location || errors.address ? "border-red-300" : "border-black/10"}`}>
                      <MapPin size={18} className="mt-0.5 shrink-0 text-[#668B53]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium text-[#080808]">{mapLocation?.label || "Select delivery location"}</span>
                        <span className="mt-1 block text-[13px] text-[#080808]/50">{mapLocation ? (mapLocation.label || "Location confirmed") : "Search or use your current location"}</span>
                      </span>
                    </button>
                    {(errors.location || errors.address) && <p className="mt-2 text-[12px] text-red-600">{errors.location || errors.address}</p>}
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40" htmlFor="instructions">Delivery instructions (optional)</label>
                    <textarea id="instructions" name="instructions" value={form.instructions} onChange={(event) => set("instructions", event.target.value)} rows={3} className="mt-3 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-[14px] text-[#080808] outline-none placeholder:text-[#080808]/30 focus:border-[#668B53]" placeholder="Gate code, directions, or a note for the rider?" />
                  </div>
                </div>
              ) : (
                <div className="mt-6">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#080808]/40">Pickup branch</p>
                  <div className="mt-3 flex items-center gap-4 border-b border-black/10 py-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#668B53]/12 text-[#4E6E3E]"><Store size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-[#080808]">Bijou Caffe</span>
                      <span className="block text-[12px] text-[#080808]/45">Kumasi, Ghana</span>
                    </span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#668B53] bg-[#668B53]"><span className="h-2 w-2 rounded-full bg-white" /></span>
                  </div>
                  <div className="mt-5">
                    <Input label="Preferred pickup time (optional)" name="pickupTime" value={form.pickupTime} onChange={(event) => set("pickupTime", event.target.value)} placeholder="e.g. 2:30 PM" />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="mt-6 space-y-6">
              <div className="divide-y divide-black/10 border-y border-black/10">
                {items.map((item) => {
                  const q = byKey.get(item.key);
                  const line = q?.lineTotalPesewas ?? cartItemLineTotal(item);
                  return (
                    <div key={item.key} className="flex items-start justify-between gap-4 py-4">
                      <div className="min-w-0">
                        <p className="text-[15px] text-[#080808]"><span className="text-[#080808]/45">{item.quantity}x</span> <span className="font-medium">{item.name}</span></p>
                        {item.selections.length > 0 && <p className="mt-1 text-[12px] text-[#080808]/45">{item.selections.map((s) => s.optionLabel).join(", ")}</p>}
                      </div>
                      <p className="text-[15px] font-medium text-[#080808]">{formatGhs(line)}</p>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 text-[14px]">
                <div className="flex items-center justify-between"><span className="text-[#080808]/60">Subtotal</span><span>{formatGhs(subtotal)}</span></div>
                {discountTotal > 0 && <div className="flex items-center justify-between text-[#668B53]"><span>Discount</span><span>-{formatGhs(discountTotal)}</span></div>}
                <div className="flex items-center justify-between"><span className="text-[#080808]/60">Delivery</span><span>{fulfilment === "DELIVERY" ? "Calculated at checkout" : "Pickup"}</span></div>
                <div className="flex items-center justify-between border-t border-black/10 pt-3 text-[16px] font-semibold"><span>Total</span><span>{formatGhs(total)}</span></div>
              </div>

              <div className="border-t border-black/10 pt-4 text-[14px] text-[#080808]/70">
                <p><span className="text-[#080808]/45">Fulfilment:</span> {fulfilment === "DELIVERY" ? "Delivery" : "Pickup"}</p>
                <p className="mt-1"><span className="text-[#080808]/45">{fulfilment === "DELIVERY" ? "Location:" : "Branch:"}</span> {fulfilment === "DELIVERY" ? (mapLocation?.label?.split(",").slice(0,2).join(", ") || form.address || "Not selected") : "Bijou Caffe, Kumasi"}</p>
                <p className="mt-1"><span className="text-[#080808]/45">Contact:</span> {form.phone || "?"}</p>
                <button type="button" onClick={() => goTo(2)} className="mt-3 text-[13px] font-medium text-[#668B53] underline-offset-4 hover:underline">Edit details</button>
              </div>

              <div className="rounded-xl bg-[#FAFAF8] px-4 py-3 text-[13px] text-[#080808]/60">Payment method: Paystack</div>

              {submitError && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{submitError}</div>}
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/96 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-4 sm:px-6">
          {step > 1 && <button type="button" onClick={goBack} className="inline-flex min-h-[52px] items-center justify-center rounded-md border border-black/10 px-5 text-[14px] font-medium text-[#080808]">Back</button>}
          {step < 3 ? (
            <button type="button" onClick={goNext} className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-md bg-[#D93A2B] px-6 text-[15px] font-semibold text-white transition hover:bg-[#c73324]">Continue <ArrowRight size={16} /></button>
          ) : (
            <button type="button" onClick={placeOrder} disabled={submitting || redirectingToPayment} className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-md bg-[#D93A2B] px-6 text-[15px] font-semibold text-white transition hover:bg-[#c73324] disabled:opacity-60">
              {submitting || redirectingToPayment ? <><Loader2 size={16} className="animate-spin" /> Processing...</> : `Pay ${formatGhs(total)}`}
            </button>
          )}
        </div>
      </div>

      {showLocationModal && (
        <div className="fixed inset-0 z-[12000] flex items-end justify-center bg-black/35 sm:items-center sm:px-4 sm:py-6" role="dialog" aria-modal="true" aria-label="Select location" onClick={() => setShowLocationModal(false)}>
          <div className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-[24px] bg-white shadow-[0_-20px_60px_rgba(0,0,0,0.16)] sm:max-w-xl sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => { (e.currentTarget as any)._dragY = e.touches[0].clientY; }}
            onTouchMove={(e) => { const start = (e.currentTarget as any)._dragY; if (typeof start !== 'number') return; const dy = e.touches[0].clientY - start; if (dy > 0) { e.currentTarget.style.transform = `translateY(${dy}px)`; e.currentTarget.style.transition = 'none'; } }}
            onTouchEnd={(e) => { const start = (e.currentTarget as any)._dragY; const dy = typeof start === 'number' ? (e.changedTouches[0].clientY - start) : 0; e.currentTarget.style.transition = ''; e.currentTarget.style.transform = ''; if (dy > 120) setShowLocationModal(false); (e.currentTarget as any)._dragY = null; }}
          >
            <div className="px-5 pt-3 sm:px-6">
              <div className="mx-auto mb-4 mt-1 h-1 w-10 rounded-full bg-black/15 sm:hidden" />
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-[24px] font-semibold tracking-[-0.01em] text-[#080808]">Location</h2>
                <button type="button" onClick={() => setShowLocationModal(false)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#080808]/55 hover:bg-black/[0.04]" aria-label="Close"><X size={20} /></button>
              </div>
              <div className="mt-5 inline-flex rounded-full bg-[#F5F5F2] p-1">
                {(["DELIVERY", "PICKUP"] as Fulfilment[]).map((option) => {
                  const active = fulfilment === option;
                  return (
                    <button key={option} type="button" onClick={() => { setFulfilment(option); setErrors((p) => { const n = { ...p }; delete n.address; delete n.location; return n; }); }} className={`min-w-[108px] rounded-full px-5 py-2.5 text-[14px] font-medium transition ${active ? "bg-white text-[#080808] shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-[#080808]/55"}`}>
                      {option === "DELIVERY" ? "Delivery" : "Pickup"}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-4 pt-5 sm:px-6">
              {fulfilment === "DELIVERY" ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    <MapPin size={18} className="mt-0.5 shrink-0 text-[#668B53]" />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-5 text-[#080808]">{draftMapLocation?.label || mapLocation?.label || "Select a delivery location"}</p>
                      <p className="mt-1 text-[12px] text-[#080808]/45">Bijou Caffe, Kumasi</p>
                    </div>
                  </div>

                  <div>
                    <div className="relative">
                      <MapPin size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#080808]/35" />
                      <input id="location-search" type="text" value={locationQuery} onChange={(e) => { setLocationQuery(e.target.value); setLocationSearchTouched(true); }} placeholder="Search preferred location" className="h-12 w-full rounded-full border border-black/10 bg-white pl-11 pr-12 text-[14px] text-[#080808] outline-none placeholder:text-[#080808]/35 focus:border-[#668B53]" autoComplete="off" />
                      <button type="button" onClick={useCurrentLocation} className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#668B53] hover:bg-[#F5F5F2]" aria-label="Use current location" title="Use current location">
                        {locStatus === "loading" ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={17} />}
                      </button>
                    </div>
                    {locationSearchTouched && locationQuery.trim().length >= 3 && (locationSearchError || locationResults.length > 0 || (!locationSearchLoading && locationResults.length === 0)) && (
                      <div className="mt-2 overflow-hidden rounded-2xl border border-black/8 bg-white">
                        {locationSearchError ? <p className="px-4 py-3 text-[13px] text-amber-800">{locationSearchError}</p> : locationResults.length > 0 ? (
                          <ul className="max-h-56 overflow-y-auto py-1">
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
                  </div>

                  {locError && <p className="text-[13px] leading-6 text-amber-800">{locError}</p>}

                  {locationMode === "MAP" && (
                    <div className="overflow-hidden rounded-2xl border border-black/8">
                      <DeliveryLocationMap value={draftMapLocation ? { lat: draftMapLocation.lat, lng: draftMapLocation.lng } : null} interactive={true} onChange={onMapPick} heightClassName="h-52 sm:h-64" />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-4">
                    <button type="button" onClick={() => { setLocationMode("MAP"); setLocError(null); if (!draftMapLocation) setLocStatus("idle"); }} className="text-[13px] font-medium text-[#668B53] underline-offset-4 hover:underline">Choose on map</button>
                    {draftMapLocation && <button type="button" onClick={() => { setDraftMapLocation(null); setLocStatus("idle"); setLocError(null); }} className="text-[13px] text-[#080808]/45 underline-offset-4 hover:underline">Remove</button>}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <button type="button" className="flex w-full items-center gap-4 rounded-2xl border border-[#668B53] bg-[#F3F7F1] px-4 py-4 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7ACD5D]/15 text-[#4f7a3a]"><Store size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-[#080808]">Bijou Caffe</span>
                      <span className="mt-0.5 block text-[13px] text-[#080808]/50">Kumasi, Ghana</span>
                    </span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#668B53] bg-[#668B53]"><span className="h-2 w-2 rounded-full bg-white" /></span>
                  </button>
                  <p className="text-[13px] leading-6 text-[#080808]/45">Pickup is available at Bijou Caffe.</p>
                </div>
              )}
            </div>

            <div className="border-t border-black/[0.06] bg-white px-5 py-4 pb-[calc(env(safe-area-inset-bottom)+16px)] sm:px-6">
              <button type="button" onClick={confirmLocationSelection} disabled={!canConfirmLocation} className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#668B53] px-6 text-[15px] font-semibold text-white transition hover:bg-[#567545] disabled:cursor-not-allowed disabled:opacity-45">Confirm Location</button>
            </div>
          </div>
        </div>
      )}

      {showAuthPrompt && (
        <div className="fixed inset-0 z-[12000] flex items-center justify-center bg-black/45 px-4 py-6" role="dialog" aria-modal="true" aria-label="Login to continue">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.45)] sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#080808]/40">Account required</p>
            <h2 className="mt-3 text-[2rem] font-semibold tracking-[-0.02em] text-[#080808]">Login to continue</h2>
            <p className="mt-3 text-[14px] leading-7 text-[#080808]/60">Please log in or create an account to place your order and complete your payment.</p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/login?next=%2Fcheckout" className="inline-flex items-center justify-center rounded-full bg-[#D93A2B] px-6 py-3 text-sm font-semibold text-white">Log In</Link>
              <Link href="/register?next=%2Fcheckout" className="inline-flex items-center justify-center rounded-full border border-black/10 px-6 py-3 text-sm font-semibold text-[#080808]">Create Account</Link>
              <button type="button" onClick={() => setShowAuthPrompt(false)} className="mt-1 text-sm font-medium text-[#080808]/55">Continue shopping</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
