"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Bell, BellOff, CheckCircle2, ChevronDown, ExternalLink, MapPin, Navigation, Package, Phone, RefreshCw, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { DeliveryProgress, EmptyState, ListSkeleton, StatusBadge } from "@/components/rider/rider-ui";
import { getNotifySoundEnabled, installNotifyAudioUnlock, setNotifySoundEnabled } from "@/lib/notify-sound";

const DeliveryLocationMap = dynamic(() => import("@/components/ui/delivery-location-map").then((m) => m.DeliveryLocationMap), { ssr: false });

type Delivery = {
  id: string;
  orderReference: string;
  status: string;
  assignedAt?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  dropoffLocation?: { address?: string | null } | null;
  order?: {
    totalPesewas?: number;
    customer?: { fullName?: string | null; phone?: string | null } | null;
    delivery?: {
      address?: string | null;
      instructions?: string | null;
      mapLocation?: { lat: number; lng: number; accuracy?: number | null; source?: string | null; capturedAt?: string | null; label?: string | null } | null;
    } | null;
    items?: Array<{ name: string; quantity: number }>;
  } | null;
};

function gmapsDirectionsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&travelmode=driving`;
}

function gmapsSearchUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

const NEXT_ACTIONS: Record<string, Array<{ status: string; label: string; tone: "primary" | "danger" }>> = {
  ACCEPTED: [{ status: "RIDER_ARRIVED", label: "I’ve arrived at the cafe", tone: "primary" }],
  RIDER_ARRIVED: [{ status: "COLLECTED", label: "Confirm collection", tone: "primary" }],
  COLLECTED: [{ status: "OUT_FOR_DELIVERY", label: "Start delivery", tone: "primary" }],
  OUT_FOR_DELIVERY: [
    { status: "DELIVERED", label: "Mark delivered", tone: "primary" },
    { status: "FAILED", label: "Report issue", tone: "danger" },
  ],
};

const ACTIVE = new Set(["ASSIGNED", "ACCEPTED", "RIDER_ARRIVED", "COLLECTED", "OUT_FOR_DELIVERY"]);

export default function RiderDeliveriesPage() {
  const { push } = useToast();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState<{ id: string; status: string } | null>(null);
  const [note, setNote] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const [soundOn, setSoundOn] = useState<boolean>(() => getNotifySoundEnabled("rider"));
  const seenAssignedRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => { setNotifySoundEnabled("rider", soundOn); }, [soundOn]);
  useEffect(() => installNotifyAudioUnlock(), []);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const d = await apiFetch<{ deliveries: Delivery[] }>("/rider/deliveries");
      const next = Array.isArray(d.deliveries) ? d.deliveries : [];
      const assignedIds = next.filter((x) => x.status === "ASSIGNED").map((x) => x.id);
      if (!initializedRef.current) {
        initializedRef.current = true;
        seenAssignedRef.current = new Set(assignedIds);
      } else {
        const fresh = assignedIds.filter((id) => !seenAssignedRef.current.has(id));
        if (fresh.length > 0) {
          fresh.forEach((id) => seenAssignedRef.current.add(id));
          // Real-time notification bell handles sound/browser notification to avoid duplicates.
        }
        // Keep seen set from growing unbounded.
        seenAssignedRef.current = new Set(assignedIds);
      }
      setDeliveries(next);
    } catch (e: any) {
      const msg = e?.message || "Failed to load deliveries";
      setError(msg);
      if (silent) push(msg, "error");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => { void load(true); }, 15000);
    return () => window.clearInterval(id);
  }, [load]);

  const activeDeliveries = useMemo(
    () => deliveries.filter((d) => ACTIVE.has(d.status)).sort((a, b) => {
      const prio = (s: string) => (s === "ASSIGNED" ? 0 : s === "OUT_FOR_DELIVERY" ? 1 : s === "COLLECTED" ? 2 : s === "RIDER_ARRIVED" ? 3 : 4);
      const pa = prio(a.status); const pb = prio(b.status);
      if (pa !== pb) return pa - pb;
      return +new Date(b.updatedAt || b.createdAt || 0) - +new Date(a.updatedAt || a.createdAt || 0);
    }),
    [deliveries],
  );

  const confirmDelivery = confirming?.status === "DELIVERED"
    ? activeDeliveries.find((d) => d.id === confirming.id) ?? deliveries.find((d) => d.id === confirming.id) ?? null
    : null;
  const confirmBusy = confirmDelivery ? busy === `${confirmDelivery.id}:DELIVERED` : false;

  useEffect(() => {
    if (!confirmDelivery) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmBusy) setConfirming(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelivery, confirmBusy]);

  async function runAction(key: string, fn: () => Promise<any>, successMessage: string) {
    setBusy(key);
    try {
      await fn();
      push(successMessage, "success");
      setConfirming(null);
      setNote("");
      setRecipientName("");
      setFailureReason("");
      await load(true);
    } catch (e: any) {
      push(e?.message || "Action failed", "error");
    } finally {
      setBusy(null);
    }
  }

  async function accept(id: string) {
    await runAction(`${id}:accept`, () => apiFetch(`/rider/deliveries/${id}/accept`, { method: "POST" }), "Assignment accepted");
  }

  async function reject(id: string) {
    const reason = window.prompt("Reason for rejection (optional)") || "";
    await runAction(`${id}:reject`, () => apiFetch(`/rider/deliveries/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }), "Assignment rejected");
  }

  async function submitStatus(delivery: Delivery, status: string) {
    if (status === "FAILED") {
      const reason = failureReason.trim();
      if (!reason) { push("Please enter a failure reason", "error"); return; }
      await runAction(`${delivery.id}:${status}`, () => apiFetch(`/rider/deliveries/${delivery.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, reason, note: note.trim() || undefined }),
      }), "Delivery marked as failed");
      return;
    }
    if (status === "DELIVERED") {
      const proof: Record<string, string> = {};
      if (recipientName.trim()) proof.recipientName = recipientName.trim();
      await runAction(`${delivery.id}:${status}`, () => apiFetch(`/rider/deliveries/${delivery.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, proof, note: note.trim() || undefined }),
      }), "Delivery completed");
      return;
    }
    await runAction(`${delivery.id}:${status}`, () => apiFetch(`/rider/deliveries/${delivery.id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }), status === "RIDER_ARRIVED" ? "Arrival confirmed" : status === "COLLECTED" ? "Collection confirmed" : "Status updated");
  }

  async function sendLocation() {
    if (!navigator.geolocation) { push("Geolocation is not supported on this device", "error"); return; }
    setBusy("location");
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        await apiFetch("/rider/location", { method: "POST", body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }) });
        push("Location updated", "success");
      } catch (e: any) {
        push(e?.message || "Location update failed", "error");
      } finally {
        setBusy(null);
      }
    }, (err) => {
      setBusy(null);
      push(err.message || "Location permission denied", "error");
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/40">Deliveries</p>
          <h1 className="mt-1 font-display text-4xl tracking-[0.01em] text-brand-black">Active deliveries</h1>
          <p className="mt-2 text-sm text-brand-black/55">Handle assignments and update each delivery as you go.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition ${soundOn ? "border-[#7ACD5D]/30 bg-[#F2FAEE] text-[#3F6A33]" : "border-black/10 bg-white text-brand-black/65 hover:bg-black/[0.02]"}`}
            aria-pressed={soundOn}
            title={soundOn ? "Sound on for new assignments" : "Sound off"}
          >
            {soundOn ? <Bell size={15} /> : <BellOff size={15} />}
            <span className="hidden sm:inline">{soundOn ? "Sound on" : "Sound off"}</span>
          </button>
          <button
            onClick={() => void load()}
            disabled={loading || busy === "location"}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-[13px] font-semibold text-brand-black/75 hover:bg-black/[0.02] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={sendLocation}
            disabled={busy === "location"}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-brand-black px-4 py-2 text-[13px] font-semibold text-white hover:bg-brand-black/90 disabled:opacity-50"
          >
            <Navigation size={15} />
            {busy === "location" ? "Sending..." : "Send location"}
          </button>
        </div>
      </div>

      {error && !loading && deliveries.length === 0 ? (
        <div className="rounded-3xl border border-red-100 bg-red-50/60 p-6">
          <p className="font-display text-2xl text-brand-black">Could not load deliveries</p>
          <p className="mt-2 text-sm text-brand-black/60">{error}</p>
          <button onClick={() => void load()} className="mt-4 inline-flex items-center rounded-full bg-brand-black px-5 py-2.5 text-sm font-semibold text-white">Try again</button>
        </div>
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : activeDeliveries.length === 0 ? (
        <EmptyState
          title="No active deliveries"
          message="When a delivery is assigned to you, it will appear here with the next action ready."
          icon={<Package size={22} />}
        />
      ) : (
        <div className="space-y-4">
          {activeDeliveries.map((d) => {
            const order = d.order;
            const customer = order?.customer;
            const address = d.dropoffLocation?.address || order?.delivery?.address || "Address unavailable";
            const instructions = order?.delivery?.instructions;
            const nextActions = NEXT_ACTIONS[d.status] || [];
            const isExpanded = !!expanded[d.id];
            const activeConfirm = confirming?.id === d.id ? confirming.status : null;

            return (
              <article key={d.id} className="overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(8,8,8,0.03)]">
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-black/35">{d.orderReference}</p>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-2 font-display text-[2rem] leading-none tracking-[0.01em] text-brand-black">{formatGhs(order?.totalPesewas || 0)}</p>
                    </div>
                    {d.status === "ASSIGNED" && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200/80">
                        Action needed
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <DeliveryProgress status={d.status} />
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Customer</p>
                      <p className="mt-1.5 text-sm font-semibold text-brand-black">{customer?.fullName || "Customer"}</p>
                      {customer?.phone ? (
                        <a href={`tel:${customer.phone}`} className="mt-1.5 inline-flex min-h-[36px] items-center gap-2 text-sm font-medium text-[#4D8A39] hover:underline">
                          <Phone size={14} />
                          {customer.phone}
                        </a>
                      ) : (
                        <p className="mt-1.5 text-sm text-brand-black/40">No phone number</p>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Drop-off</p>
                      <p className="mt-1.5 flex items-start gap-2 text-sm leading-6 text-brand-black/75">
                        <MapPin size={15} className="mt-0.5 shrink-0 text-brand-black/35" />
                        <span className="break-words">{address}</span>
                      </p>
                    </div>
                  </div>

                  {instructions ? (
                    <div className="mt-4 rounded-2xl border border-[#E7EFE2] bg-[#F7FAF5] px-3.5 py-3">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5F7A54]">Delivery instructions</p>
                      <p className="mt-1.5 text-sm leading-6 text-brand-black/75">{instructions}</p>
                    </div>
                  ) : null}

                  {(() => {
                    const loc = order?.delivery?.mapLocation;
                    const hasCoords = !!loc && typeof loc.lat === "number" && typeof loc.lng === "number";
                    const mapsUrl = hasCoords ? gmapsDirectionsUrl(loc!.lat, loc!.lng) : (address && address !== "Address unavailable" ? gmapsSearchUrl(address) : null);
                    const showMap = !!expanded[`map:${d.id}`];
                    return (
                      <div className="mt-4 rounded-2xl border border-black/[0.07] bg-[#FAFAF8] p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/35">Customer location</p>
                              {hasCoords && <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF8E8] px-2 py-0.5 text-[10px] font-semibold text-[#3F7A2D] ring-1 ring-[#7ACD5D]/20">GPS shared</span>}
                            </div>
                            <p className="mt-1.5 text-[12px] leading-5 text-brand-black/55">
                              {hasCoords ? (loc?.label || "Exact destination pinned by the customer.") : "No GPS pin for this order. Use the written address."}
                            </p>
                          </div>
                          {mapsUrl && (
                            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#7ACD5D] px-4 py-2 text-[12px] font-semibold text-[#0A1408] hover:bg-[#8AD96E]">
                              <Navigation size={14} />
                              Navigate
                              <ExternalLink size={13} className="opacity-70" />
                            </a>
                          )}
                        </div>

                        {hasCoords && (
                          <div className="mt-3">
                            <button type="button" onClick={() => setExpanded((m) => ({ ...m, [`map:${d.id}`]: !m[`map:${d.id}`] }))} className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#4D8A39] hover:text-[#3E722D]">
                              <ChevronDown size={14} className={`transition-transform ${showMap ? "rotate-180" : ""}`} />
                              {showMap ? "Hide map preview" : "View map preview"}
                            </button>
                            {showMap && (
                              <div className="mt-3 space-y-2">
                                <DeliveryLocationMap value={{ lat: loc!.lat, lng: loc!.lng }} interactive={false} heightClassName="h-44" />
                                <p className="text-[11px] text-brand-black/45">
                                  Pinned location: {loc!.lat.toFixed(5)}, {loc!.lng.toFixed(5)}
                                  {typeof loc!.accuracy === "number" ? ` · ~${Math.round(loc!.accuracy)}m accuracy` : ""}
                                  {loc!.label ? ` · ${loc!.label}` : ""}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setExpanded((m) => ({ ...m, [d.id]: !m[d.id] }))}
                      className="inline-flex items-center gap-2 text-[12px] font-semibold text-brand-black/55 hover:text-brand-black"
                    >
                      <ChevronDown size={15} className={`transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      {isExpanded ? "Hide order items" : `View order items (${(order?.items || []).length})`}
                    </button>
                    {isExpanded && (
                      <div className="mt-3 rounded-2xl bg-[#FAFAF8] px-3.5 py-3">
                        <ul className="space-y-2">
                          {(order?.items || []).length === 0 ? (
                            <li className="text-sm text-brand-black/45">No items available.</li>
                          ) : (
                            (order?.items || []).map((it, idx) => (
                              <li key={`${it.name}-${idx}`} className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="text-brand-black/75">{it.name}</span>
                                <span className="shrink-0 font-medium text-brand-black/55">x{it.quantity}</span>
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-black/[0.06] bg-[#FCFCFA] px-4 py-4 sm:px-5">
                  {d.status === "ASSIGNED" && (
                    <div className="space-y-3">
                      <p className="text-[12px] text-brand-black/55">New assignment. Accept it to start this delivery.</p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                          onClick={() => void accept(d.id)}
                          disabled={busy === `${d.id}:accept` || busy === `${d.id}:reject`}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#7ACD5D] px-5 py-2.5 text-sm font-semibold text-[#0A1408] transition hover:bg-[#8AD96E] disabled:opacity-50"
                        >
                          <CheckCircle2 size={16} />
                          {busy === `${d.id}:accept` ? "Accepting..." : "Accept delivery"}
                        </button>
                        <button
                          onClick={() => void reject(d.id)}
                          disabled={busy === `${d.id}:accept` || busy === `${d.id}:reject`}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-brand-black/75 transition hover:bg-black/[0.02] disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          {busy === `${d.id}:reject` ? "Rejecting..." : "Reject"}
                        </button>
                      </div>
                    </div>
                  )}

                  {d.status !== "ASSIGNED" && nextActions.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-[12px] font-medium text-brand-black/55">Next step</p>
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        {nextActions.map((a) => (
                          <button
                            key={a.status}
                            onClick={() => {
                              if (a.status === "DELIVERED" || a.status === "FAILED") {
                                setConfirming((c) => (c?.id === d.id && c.status === a.status ? null : { id: d.id, status: a.status }));
                                setNote("");
                                setRecipientName("");
                                setFailureReason("");
                              } else {
                                void submitStatus(d, a.status);
                              }
                            }}
                            disabled={!!busy}
                            className={`inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                              a.tone === "danger"
                                ? "border border-red-200 bg-white text-red-700 hover:bg-red-50"
                                : "bg-brand-black text-white hover:bg-brand-black/90"
                            }`}
                          >
                            {busy === `${d.id}:${a.status}` ? "Updating..." : a.label}
                          </button>
                        ))}
                      </div>



                      {activeConfirm === "FAILED" && confirming?.id === d.id && (
                        <div className="rounded-2xl border border-red-200/80 bg-red-50/40 p-4">
                          <p className="text-sm font-semibold text-brand-black">Report delivery issue</p>
                          <p className="mt-1 text-[12px] leading-5 text-brand-black/55">A reason is required so the team can follow up.</p>
                          <div className="mt-3 grid gap-3">
                            <label className="block">
                              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/40">Failure reason <span className="text-red-500">*</span></span>
                              <input value={failureReason} onChange={(e) => setFailureReason(e.target.value)} className="mt-1.5 w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm text-brand-black outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100" placeholder="e.g. Customer unreachable" />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/40">Note (optional)</span>
                              <input value={note} onChange={(e) => setNote(e.target.value)} className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-brand-black outline-none focus:border-[#7ACD5D] focus:ring-2 focus:ring-[#7ACD5D]/15" placeholder="Extra details" />
                            </label>
                          </div>
                          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                            <button onClick={() => void submitStatus(d, "FAILED")} disabled={busy === `${d.id}:FAILED`} className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                              {busy === `${d.id}:FAILED` ? "Submitting..." : "Mark as failed"}
                            </button>
                            <button onClick={() => setConfirming(null)} className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-brand-black/70">Cancel</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmDelivery && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="confirm-delivery-title">
          <button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => { if (!confirmBusy) setConfirming(null); }}
          />
          <div className="relative z-10 w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-black/10 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="confirm-delivery-title" className="text-xl font-semibold tracking-tight text-brand-black">Confirm Delivery</h2>
                <p className="mt-2 text-sm leading-6 text-brand-black/60">
                  Confirm that order <span className="font-semibold text-brand-black">{confirmDelivery.orderReference}</span> was handed over. Add the recipient name if available.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/45">Recipient name (optional)</span>
                <input
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  disabled={confirmBusy}
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm text-brand-black outline-none transition focus:border-[#7ACD5D] focus:ring-2 focus:ring-[#7ACD5D]/15 disabled:opacity-60"
                  placeholder="Who received the order?"
                  autoFocus
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-black/45">Delivery note (optional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={confirmBusy}
                  rows={4}
                  className="mt-1.5 w-full resize-y rounded-xl border border-black/10 bg-white px-3 py-3 text-sm text-brand-black outline-none transition focus:border-[#7ACD5D] focus:ring-2 focus:ring-[#7ACD5D]/15 disabled:opacity-60"
                  placeholder="Optional note for the team (e.g. left with receptionist)"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => { if (!confirmBusy) setConfirming(null); }}
                disabled={confirmBusy}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-brand-black/75 hover:bg-black/[0.02] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submitStatus(confirmDelivery, "DELIVERED")}
                disabled={confirmBusy}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#7ACD5D] px-5 py-2.5 text-sm font-semibold text-[#0A1408] shadow-[0_10px_24px_-14px_rgba(122,205,93,0.8)] hover:bg-[#8AD96E] disabled:opacity-50"
              >
                {confirmBusy ? "Completing delivery..." : "Confirm Delivery"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
