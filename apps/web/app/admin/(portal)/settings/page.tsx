"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

export default function AdminSettingsPage() {
  const { push } = useToast();
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<{ settings: any }>("/admin/settings")
      .then((d) => setSettings(d.settings))
      .catch((e: any) => push(e?.message || "Failed to load settings", "error"))
      .finally(() => setLoading(false));
  }, [push]);

  async function save() {
    setSaving(true);
    try {
      const payload: any = {};
      for (const k of ["cafeInfo","contact","openingHours","delivery","operations","preparation","notifications","announcements","dispatch","reservations","orderConfirmation","estimation"]) {
        if (settings?.[k] !== undefined) payload[k] = settings[k];
      }
      if (payload.contact) {
        payload.contact = {
          ...payload.contact,
          email: payload.contact.email?.trim() || null,
          phone: payload.contact.phone?.trim() || null,
          address: payload.contact.address?.trim() || null,
        };
      }
      if (payload.cafeInfo) {
        payload.cafeInfo = { ...payload.cafeInfo, description: payload.cafeInfo.description?.trim() || null };
      }
      if (payload.operations) {
        payload.operations = { ...payload.operations, closureMessage: payload.operations.closureMessage?.trim() || null };
      }
      if (payload.announcements) {
        payload.announcements = { ...payload.announcements, message: payload.announcements.message?.trim() || null };
      }
      const data = await apiFetch<{ settings: any }>("/admin/settings", { method: "PATCH", body: JSON.stringify(payload) });
      setSettings(data.settings);
      push("Settings saved", "success");
    } catch (e: any) { push(e?.message || "Failed to save settings", "error"); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="p-8 text-sm text-brand-black/75">Loading settings...</div>;
  if (!settings) return <div className="p-8 text-sm text-brand-black/75">No settings found.</div>;

  const set = (path: string[], value: any) => {
    setSettings((prev: any) => {
      const next = clone(prev);
      let cur = next;
      for (let i = 0; i < path.length - 1; i++) {
        cur[path[i]] = cur[path[i]] ?? {};
        cur = cur[path[i]];
      }
      cur[path[path.length - 1]] = value;
      return next;
    });
  };

  const ops = settings.operations || {};
  const prep = settings.preparation || {};
  const estimation = settings.estimation || {};
  const notif = settings.notifications || {};
  const ann = settings.announcements || {};
  const cafe = settings.cafeInfo || {};
  const contact = settings.contact || {};
  const delivery = settings.delivery || {};
  const dispatch = settings.dispatch || {};
  const reservations = settings.reservations || {};
  const orderConfirmation = settings.orderConfirmation || { mode: "MANUAL" };
  const hours: any[] = Array.isArray(settings.openingHours) ? settings.openingHours : [];
  const updateHour = (idx: number, key: string, value: any) => {
    const next = hours.map((h, i) => i === idx ? { ...h, [key]: value } : h);
    set(["openingHours"], next);
  };
  const addHour = () => set(["openingHours"], [...hours, { day: "Monday", open: "09:00", close: "21:00", closed: false }]);
  const removeHour = (idx: number) => set(["openingHours"], hours.filter((_, i) => i !== idx));

  const changeOrderConfirmationMode = (mode: "AUTOMATIC" | "MANUAL") => {
    if (mode === (orderConfirmation.mode || "MANUAL")) return;
    const msg = mode === "AUTOMATIC"
      ? "Switch to Automatic confirmation?\n\nNew orders will be confirmed and sent to Kitchen automatically after successful Paystack payment verification. Existing pending orders will not be changed."
      : "Switch to Manual confirmation?\n\nNew paid orders will wait for an admin to confirm them before Kitchen receives them. Existing pending orders will not be changed.";
    if (!window.confirm(msg)) return;
    set(["orderConfirmation", "mode"], mode);
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Settings</h1>
          <p className="mt-2 text-sm text-brand-black/75">Manage business information, operations, delivery, and dispatch configuration.</p>
        </div>
        <button onClick={save} disabled={saving} className="rounded-xl bg-brand-black px-5 py-3 text-sm font-semibold text-white hover:bg-accent disabled:opacity-50">{saving ? "Saving..." : "Save Settings"}</button>
      </div>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-semibold">Order Confirmation</h2>
              <p className="mt-1 text-sm text-brand-black/70">Choose how paid orders are confirmed before Kitchen receives them.</p>
            </div>
            <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${orderConfirmation.mode === "AUTOMATIC" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
              {orderConfirmation.mode === "AUTOMATIC" ? "Automatic" : "Manual"}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={`rounded-xl border p-4 cursor-pointer transition ${orderConfirmation.mode === "AUTOMATIC" ? "border-emerald-400 bg-emerald-50/40" : "border-black/10 bg-white hover:bg-black/[0.02]"}`}>
              <div className="flex items-start gap-3">
                <input type="radio" name="orderConfirmationMode" checked={orderConfirmation.mode === "AUTOMATIC"} onChange={() => changeOrderConfirmationMode("AUTOMATIC")} className="mt-1" />
                <div>
                  <p className="text-sm font-semibold text-brand-black">Automatic confirmation</p>
                  <p className="mt-1 text-xs leading-5 text-brand-black/70">After Paystack payment is successfully verified, the order is confirmed automatically and sent to Kitchen immediately.</p>
                </div>
              </div>
            </label>
            <label className={`rounded-xl border p-4 cursor-pointer transition ${orderConfirmation.mode !== "AUTOMATIC" ? "border-amber-400 bg-amber-50/40" : "border-black/10 bg-white hover:bg-black/[0.02]"}`}>
              <div className="flex items-start gap-3">
                <input type="radio" name="orderConfirmationMode" checked={orderConfirmation.mode !== "AUTOMATIC"} onChange={() => changeOrderConfirmationMode("MANUAL")} className="mt-1" />
                <div>
                  <p className="text-sm font-semibold text-brand-black">Manual confirmation</p>
                  <p className="mt-1 text-xs leading-5 text-brand-black/70">After Paystack payment is verified, the order stays paid but awaiting admin confirmation. Kitchen receives it only after an admin confirms.</p>
                </div>
              </div>
            </label>
          </div>
          <p className="text-xs text-brand-black/60">Changing this affects new orders only. Existing pending orders are not auto-confirmed or dispatched.</p>
        </section>
        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Cafe Information</h2>
          <label className="block text-sm">Name<input value={cafe.name || ""} onChange={(e)=>set(["cafeInfo","name"], e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          <label className="block text-sm">Description<textarea value={cafe.description || ""} onChange={(e)=>set(["cafeInfo","description"], e.target.value || null)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" rows={3} /></label>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Email<input type="email" value={contact.email ?? ""} onChange={(e)=>set(["contact","email"], e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Phone<input type="tel" inputMode="tel" value={contact.phone ?? ""} onChange={(e)=>set(["contact","phone"], e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          </div>
          <label className="block text-sm">Address<input value={contact.address || ""} onChange={(e)=>set(["contact","address"], e.target.value || null)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Opening Hours</h2><button type="button" onClick={addHour} className="rounded-lg border border-black/10 px-3 py-1.5 text-xs font-semibold">Add day</button></div>
          <div className="space-y-3">
            {hours.map((h, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto_auto] items-end rounded-xl border border-black/5 p-3">
                <label className="text-xs">Day<select value={h.day} onChange={(e)=>updateHour(idx,"day",e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-2 py-2 text-sm">{DAYS.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
                <label className="text-xs">Open<input type="time" value={h.open || "09:00"} onChange={(e)=>updateHour(idx,"open",e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-2 py-2 text-sm" /></label>
                <label className="text-xs">Close<input type="time" value={h.close || "21:00"} onChange={(e)=>updateHour(idx,"close",e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-2 py-2 text-sm" /></label>
                <label className="flex items-center gap-2 text-xs pb-2"><input type="checkbox" checked={!!h.closed} onChange={(e)=>updateHour(idx,"closed",e.target.checked)} /> Closed</label>
                <button type="button" onClick={()=>removeHour(idx)} className="rounded-lg border border-red-200 px-2 py-2 text-xs text-red-600">Remove</button>
              </div>
            ))}
            {hours.length === 0 && <p className="text-sm text-brand-black/80">No opening hours configured.</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Operations</h2>
          {[
            ["acceptingOrders","Accepting Orders"],
            ["pickupEnabled","Pickup Enabled"],
            ["deliveryEnabled","Delivery Enabled"],
            ["temporaryClosure","Temporary Closure"],
          ].map(([k,label]) => (
            <label key={k} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!ops[k]} onChange={(e)=>set(["operations",k], e.target.checked)} /> {label}</label>
          ))}
          <label className="block text-sm">Closure message<input value={ops.closureMessage || ""} onChange={(e)=>set(["operations","closureMessage"], e.target.value || null)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Delivery</h2>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!delivery.enabled} onChange={(e)=>set(["delivery","enabled"], e.target.checked)} /> Delivery enabled</label>
          <label className="block text-sm">Base delivery fee (pesewas)<input type="number" min={0} value={delivery.baseFeePesewas ?? 0} onChange={(e)=>set(["delivery","baseFeePesewas"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          <label className="block text-sm">Service areas (comma-separated)<input value={(delivery.serviceAreas || []).join(", ")} onChange={(e)=>set(["delivery","serviceAreas"], e.target.value.split(",").map((s:string)=>s.trim()).filter(Boolean))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Preparation Targets</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Target minutes<input type="number" min={1} value={prep.targetMinutes ?? 20} onChange={(e)=>set(["preparation","targetMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Delayed threshold minutes<input type="number" min={1} value={prep.delayedThresholdMinutes ?? 30} onChange={(e)=>set(["preparation","delayedThresholdMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <div>
            <h2 className="font-semibold">Order Time Estimates</h2>
            <p className="mt-1 text-xs text-brand-black/60">Workload-aware preparation and delivery estimates shown to customers and staff. Estimates are ranges, not guarantees.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-sm">Default prep minutes<input type="number" min={1} value={estimation.defaultPreparationMinutes ?? 15} onChange={(e)=>set(["estimation","defaultPreparationMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Kitchen capacity (parallel orders)<input type="number" min={1} value={estimation.kitchenCapacity ?? 3} onChange={(e)=>set(["estimation","kitchenCapacity"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Delivery buffer (minutes)<input type="number" min={0} value={estimation.deliveryBufferMinutes ?? 8} onChange={(e)=>set(["estimation","deliveryBufferMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Min prep minutes<input type="number" min={1} value={estimation.minPreparationMinutes ?? 10} onChange={(e)=>set(["estimation","minPreparationMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max prep minutes<input type="number" min={1} value={estimation.maxPreparationMinutes ?? 120} onChange={(e)=>set(["estimation","maxPreparationMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Min delivery minutes<input type="number" min={1} value={estimation.minDeliveryMinutes ?? 15} onChange={(e)=>set(["estimation","minDeliveryMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max delivery minutes<input type="number" min={1} value={estimation.maxDeliveryMinutes ?? 90} onChange={(e)=>set(["estimation","maxDeliveryMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Busy-period multiplier (%)<input type="number" min={50} max={300} value={estimation.busyPeriodMultiplierPercent ?? 100} onChange={(e)=>set(["estimation","busyPeriodMultiplierPercent"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max delivery distance (km)<input type="number" min={1} value={estimation.maxDeliveryDistanceKm ?? 25} onChange={(e)=>set(["estimation","maxDeliveryDistanceKm"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Fallback delivery min/km<input type="number" min={1} value={estimation.fallbackDeliveryMinutesPerKm ?? 4} onChange={(e)=>set(["estimation","fallbackDeliveryMinutesPerKm"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Base delivery minutes<input type="number" min={0} value={estimation.baseDeliveryMinutes ?? 10} onChange={(e)=>set(["estimation","baseDeliveryMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Dispatch</h2>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!dispatch.autoAssignEnabled} onChange={(e)=>set(["dispatch","autoAssignEnabled"], e.target.checked)} /> Auto-assign deliveries</label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Offer expiry (seconds)<input type="number" min={15} value={dispatch.offerExpirySeconds ?? 120} onChange={(e)=>set(["dispatch","offerExpirySeconds"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max active deliveries per rider<input type="number" min={1} value={dispatch.maxActiveDeliveriesPerRider ?? 1} onChange={(e)=>set(["dispatch","maxActiveDeliveriesPerRider"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max rider GPS age (minutes)<input type="number" min={1} value={dispatch.maxRiderGpsAgeMinutes ?? 10} onChange={(e)=>set(["dispatch","maxRiderGpsAgeMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Dispatch retry interval (seconds)<input type="number" min={10} value={dispatch.dispatchRetryIntervalSeconds ?? 30} onChange={(e)=>set(["dispatch","dispatchRetryIntervalSeconds"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm sm:col-span-2">Rider selection strategy
              <select value={dispatch.selectionStrategy ?? "FASTEST_ETA"} onChange={(e)=>set(["dispatch","selectionStrategy"], e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2">
                <option value="FASTEST_ETA">Fastest ETA (ORS when available, fallback to workload)</option>
                <option value="LEAST_WORKLOAD">Least workload first</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-brand-black/55">When auto-assign is off, manual assignment remains available. GPS/route-based selection is only used when rider location is fresh and routing is configured.</p>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Reservations</h2>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!reservations.enabled} onChange={(e)=>set(["reservations","enabled"], e.target.checked)} /> Reservations enabled</label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Max party size<input type="number" min={1} value={reservations.maxPartySize ?? 12} onChange={(e)=>set(["reservations","maxPartySize"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Default duration (minutes)<input type="number" min={15} value={reservations.defaultDurationMinutes ?? 90} onChange={(e)=>set(["reservations","defaultDurationMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Min lead time (minutes)<input type="number" min={0} value={reservations.minLeadMinutes ?? 60} onChange={(e)=>set(["reservations","minLeadMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Max advance days<input type="number" min={1} value={reservations.maxAdvanceDays ?? 60} onChange={(e)=>set(["reservations","maxAdvanceDays"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Daily capacity (guests)<input type="number" min={1} value={reservations.dailyCapacity ?? 40} onChange={(e)=>set(["reservations","dailyCapacity"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
            <label className="block text-sm">Slot interval (minutes)<input type="number" min={5} value={reservations.slotIntervalMinutes ?? 30} onChange={(e)=>set(["reservations","slotIntervalMinutes"], Number(e.target.value))} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Notifications & Announcements</h2>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!notif.newOrderSoundEnabled} onChange={(e)=>set(["notifications","newOrderSoundEnabled"], e.target.checked)} /> New order sound enabled</label>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!ann.enabled} onChange={(e)=>set(["announcements","enabled"], e.target.checked)} /> Announcement enabled</label>
          <label className="block text-sm">Announcement message<input value={ann.message || ""} onChange={(e)=>set(["announcements","message"], e.target.value || null)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" /></label>
        </section>

        <button onClick={save} disabled={saving} className="rounded-xl bg-brand-black px-5 py-3 text-sm font-semibold text-white hover:bg-accent disabled:opacity-50">{saving ? "Saving..." : "Save Settings"}</button>
      </div>
    </div>
  );
}
