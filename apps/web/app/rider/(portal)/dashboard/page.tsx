"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

export default function RiderDashboardPage() {
  const { push } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try { const d = await apiFetch<any>("/rider/me"); setData(d.rider); }
    catch (e: any) { push(e?.message || "Failed to load rider profile", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function toggle() {
    if (!data) return;
    const next = data.availability === "AVAILABLE" ? "OFFLINE" : "AVAILABLE";
    setBusy(true);
    try {
      await apiFetch("/rider/availability", { method: "PATCH", body: JSON.stringify({ availability: next }) });
      await load();
    } catch (e: any) { push(e?.message || "Failed to update availability", "error"); }
    finally { setBusy(false); }
  }

  if (loading) return <p className="text-sm text-brand-black/60">Loading...</p>;
  if (!data) return <p className="text-sm text-brand-black/60">Rider profile not found.</p>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-black/10 bg-white p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-brand-black/45">Availability</p>
        <p className="mt-2 font-display text-3xl">{data.availability}</p>
        <p className="mt-1 text-sm text-brand-black/60">Approval: {data.approvalStatus}</p>
        <button disabled={busy || data.approvalStatus !== "APPROVED"} onClick={toggle} className="mt-4 rounded-xl bg-brand-black px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "Updating..." : data.availability === "AVAILABLE" ? "Go Offline" : "Go Online"}
        </button>
        {data.approvalStatus !== "APPROVED" && <p className="mt-3 text-xs text-amber-700">Your account must be approved by an administrator before going online.</p>}
      </div>
      <div className="rounded-2xl border border-black/10 bg-white p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-brand-black/45">Profile</p>
        <p className="mt-2 font-semibold">{data.user?.fullName}</p>
        <p className="text-sm text-brand-black/60">{data.user?.email} · {data.user?.phone}</p>
        <p className="text-sm text-brand-black/60 mt-1">Vehicle: {data.vehicleType || "—"}</p>
      </div>
    </div>
  );
}