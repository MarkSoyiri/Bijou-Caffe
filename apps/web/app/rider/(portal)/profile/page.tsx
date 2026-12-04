"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function RiderProfilePage() {
  const [rider, setRider] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch<{rider:any}>("/rider/me").then(d=>setRider(d.rider)).finally(()=>setLoading(false)); }, []);
  if (loading) return <p className="text-sm text-brand-black/60">Loading...</p>;
  if (!rider) return <p className="text-sm text-brand-black/60">Profile not found.</p>;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">Profile</h1>
      <div className="rounded-2xl border border-black/10 bg-white p-5 space-y-2 text-sm">
        <p><span className="text-brand-black/50">Name:</span> {rider.user?.fullName}</p>
        <p><span className="text-brand-black/50">Email:</span> {rider.user?.email}</p>
        <p><span className="text-brand-black/50">Phone:</span> {rider.user?.phone}</p>
        <p><span className="text-brand-black/50">Vehicle:</span> {rider.vehicleType || "—"} {rider.vehicleRegistration ? `(${rider.vehicleRegistration})` : ""}</p>
        <p><span className="text-brand-black/50">Approval:</span> {rider.approvalStatus}</p>
        <p><span className="text-brand-black/50">Availability:</span> {rider.availability}</p>
      </div>
    </div>
  );
}