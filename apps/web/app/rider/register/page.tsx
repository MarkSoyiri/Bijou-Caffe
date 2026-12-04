"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

export default function RiderRegisterPage() {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", password: "", vehicleType: "", vehicleRegistration: "", profilePhoto: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set(k: string, v: string) { setForm(p => ({ ...p, [k]: v })); }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setLoading(true);
    try {
      await apiFetch("/rider/register", { method: "POST", body: JSON.stringify(form) });
      push("Registration submitted. Await admin approval.", "success");
      router.push("/rider/login");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Registration failed");
    } finally { setLoading(false); }
  }

  return (
    <AuthLayout title="Rider Registration" subtitle="Join the Bijou delivery team">
      <form className="space-y-4" onSubmit={onSubmit}>
        <Input label="Full name" value={form.fullName} onChange={e=>set("fullName", e.target.value)} required />
        <Input label="Phone" value={form.phone} onChange={e=>set("phone", e.target.value)} required />
        <Input label="Email" type="email" value={form.email} onChange={e=>set("email", e.target.value)} required />
        <Input label="Password" type="password" value={form.password} onChange={e=>set("password", e.target.value)} required />
        <Input label="Vehicle type" value={form.vehicleType} onChange={e=>set("vehicleType", e.target.value)} placeholder="Motorbike, bicycle, car..." required />
        <Input label="Vehicle registration (optional)" value={form.vehicleRegistration} onChange={e=>set("vehicleRegistration", e.target.value)} />
        <Input label="Profile photo URL (optional)" value={form.profilePhoto} onChange={e=>set("profilePhoto", e.target.value)} />
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>{loading ? "Submitting..." : "Register"}</Button>
        <p className="text-sm text-brand-black/60">Already registered? <Link href="/rider/login" className="text-accent font-semibold">Sign in</Link></p>
      </form>
    </AuthLayout>
  );
}