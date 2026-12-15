"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { dashboardForRole, safeNextPath } from "@/lib/staff-auth";

declare global { interface Window { google?: any; } }

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const [step, setStep] = useState<"phone" | "otp" | "email">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [nextPath, setNextPath] = useState<string | null>(null);
  const nextPathRef = useRef<string | null>(null);
  const pushRef = useRef(push);

  useEffect(() => { pushRef.current = push; }, [push]);
  useEffect(() => {
    const n = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    setNextPath(n); nextPathRef.current = n;
  }, []);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let cancelled = false;
    function handleGoogleCredential(response: any) {
      const credential = response?.credential;
      if (!credential || cancelled) return;
      setError(null); setLoading(true);
      apiFetch<{ user: { role: string } }>("/auth/google", { method: "POST", body: JSON.stringify({ credential }) })
        .then((data) => {
          if (cancelled) return;
          pushRef.current("Signed in successfully", "success");
          const role = data.user.role;
          const dest = nextPathRef.current;
          const target = role === "CUSTOMER" ? (dest || "/account") : dashboardForRole(role);
          window.location.assign(target);
        })
        .catch((err) => { if (!cancelled) setError(err instanceof ApiClientError ? err.message : "Google sign-in failed"); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }
    function initGoogle() {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      try {
        window.google.accounts.id.initialize({ client_id: googleClientId, callback: handleGoogleCredential, auto_select: false, cancel_on_tap_outside: true });
        googleBtnRef.current.innerHTML = "";
        const btnWidth = Math.min(340, Math.floor((googleBtnRef.current.parentElement?.clientWidth || 340)));
        window.google.accounts.id.renderButton(googleBtnRef.current, { theme: "outline", size: "large", shape: "pill", width: btnWidth, text: "continue_with" });
        setGoogleReady(true);
      } catch { setGoogleReady(false); }
    }
    const existing = document.querySelector('script[data-google-gsi="true"]') as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.accounts?.id) initGoogle(); else existing.addEventListener("load", initGoogle);
      return () => { cancelled = true; existing.removeEventListener("load", initGoogle); };
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client"; script.async = true; script.defer = true; script.dataset.googleGsi = "true"; script.onload = initGoogle;
    document.head.appendChild(script);
    return () => { cancelled = true; script.onload = null; };
  }, [googleClientId]);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault(); setError(null); setLoading(true);
    try {
      const data = await apiFetch<{ message: string; resendAfterSeconds?: number }>("/auth/phone/request-otp", { method: "POST", body: JSON.stringify({ phone }) });
      setStep("otp"); setResendIn(data.resendAfterSeconds ?? 60);
      push("Verification code sent", "success");
    } catch (err) { setError(err instanceof ApiClientError ? err.message : "Could not send code"); }
    finally { setLoading(false); }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault(); setError(null); setLoading(true);
    try {
      const data = await apiFetch<{ user: { role: string } }>("/auth/phone/verify-otp", { method: "POST", body: JSON.stringify({ phone, code }) });
      push("Welcome to Bijou Caffe", "success");
      const role = data.user.role;
      const target = role === "CUSTOMER" ? (nextPath || "/account") : dashboardForRole(role);
      window.location.assign(target);
    } catch (err) { setError(err instanceof ApiClientError ? err.message : "Verification failed"); }
    finally { setLoading(false); }
  }

  async function onEmailSubmit(event: React.FormEvent) {
    event.preventDefault(); setError(null); setLoading(true);
    try {
      const data = await apiFetch<{ user: { role: string } }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      push("Signed in successfully", "success");
      const role = data.user.role;
      const target = role === "CUSTOMER" ? (nextPath || "/account") : dashboardForRole(role);
      window.location.assign(target);
    } catch (err) { setError(err instanceof ApiClientError ? err.message : "Login failed"); }
    finally { setLoading(false); }
  }

  const fieldClass = "!rounded-xl border-brand-black/10 !bg-[#FAFAFA] focus:!border-accent/40 focus:!ring-accent/10";

  return (
    <CustomerAuthLayout
      eyebrow={step === "otp" ? "Verify your number" : "Welcome to Bijou"}
      title={step === "otp" ? "Enter your code." : "Sign in with your phone."}
    >
      {step === "phone" && (
        <form className="space-y-4" onSubmit={requestOtp}>
          <Input label="Phone number" name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="e.g. 050 000 0000" className={fieldClass} />
          <p className="text-[12px] leading-5 text-brand-black/50">We?ll send a one-time code by SMS. No password needed.</p>
          {error && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
          <Button type="submit" size="lg" className="w-full !rounded-xl !bg-brand-black text-white !shadow-[0_16px_36px_-18px_rgba(8,8,8,0.45)] hover:!bg-accent" disabled={loading}>{loading ? "Sending code..." : "Continue"}</Button>
        </form>
      )}

      {step === "otp" && (
        <form className="space-y-4" onSubmit={verifyOtp}>
          <p className="text-sm text-brand-black/65">Code sent to <span className="font-semibold text-brand-black">{phone}</span></p>
          <Input label="Verification code" name="code" type="text" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0,6))} required autoComplete="one-time-code" placeholder="6-digit code" className={fieldClass} />
          {error && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
          <Button type="submit" size="lg" className="w-full !rounded-xl !bg-brand-black text-white !shadow-[0_16px_36px_-18px_rgba(8,8,8,0.45)] hover:!bg-accent" disabled={loading || code.length !== 6}>{loading ? "Verifying..." : "Verify & continue"}</Button>
          <div className="flex items-center justify-between gap-3 text-[12px]">
            <button type="button" onClick={() => { setStep("phone"); setCode(""); setError(null); }} className="font-semibold text-brand-black/55 hover:text-accent">Change number</button>
            <button type="button" disabled={resendIn > 0 || loading} onClick={(e) => void requestOtp(e as any)} className="font-semibold text-accent hover:text-accent-deep disabled:text-brand-black/35 disabled:cursor-not-allowed">{resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}</button>
          </div>
        </form>
      )}

      {step === "email" && (
        <form className="space-y-3.5" onSubmit={onEmailSubmit}>
          <Input label="Email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" placeholder="you@example.com" className={fieldClass} />
          <div className="space-y-2">
            <Input label="Password" name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" placeholder="Enter your password" className={fieldClass} />
            <div className="flex justify-end"><Link href="/forgot-password" className="text-[12px] font-semibold text-accent transition hover:text-accent-deep">Forgot password?</Link></div>
          </div>
          {error && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
          <Button type="submit" size="lg" className="w-full !rounded-xl !bg-brand-black text-white !shadow-[0_16px_36px_-18px_rgba(8,8,8,0.45)] hover:!bg-accent" disabled={loading}>{loading ? "Signing in..." : "Sign In"}</Button>
          <button type="button" onClick={() => { setStep("phone"); setError(null); }} className="w-full text-center text-[12px] font-semibold text-brand-black/55 hover:text-accent">Use phone number instead</button>
        </form>
      )}

      {googleClientId && step !== "otp" && (
        <>
          <div className="my-4 flex items-center gap-3"><div className="h-px flex-1 bg-brand-black/10" /><span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Or</span><div className="h-px flex-1 bg-brand-black/10" /></div>
          <div className="flex justify-center overflow-hidden"><div ref={googleBtnRef} className="min-h-[44px] max-w-full" /></div>
          {!googleReady && <p className="mt-2 text-center text-xs text-muted">Loading Google sign-in...</p>}
        </>
      )}

      {step === "phone" && (
        <div className="mt-4 space-y-2 text-center">
          <button type="button" onClick={() => { setStep("email"); setError(null); }} className="text-sm font-semibold text-brand-black/60 hover:text-accent">Sign in with email instead</button>
          <p className="text-[12px] text-brand-black/40">Staff member? <Link href="/staff-login" className="font-semibold text-brand-black/60 hover:text-accent">Choose your workspace</Link></p>
        </div>
      )}
    </CustomerAuthLayout>
  );
}
