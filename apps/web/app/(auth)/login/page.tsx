"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { dashboardForRole, safeNextPath } from "@/lib/staff-auth";

export default function LoginPage() {
  const { push } = useToast();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const nextPathRef = useRef<string | null>(null);
  const pushRef = useRef(push);

  useEffect(() => { pushRef.current = push; }, [push]);
  useEffect(() => {
    nextPathRef.current = safeNextPath(new URLSearchParams(window.location.search).get("next"));
  }, []);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  function goToCustomer(_target: string | null, role: string) {
    const dest = role === "CUSTOMER" ? "/" : dashboardForRole(role);
    window.location.assign(dest);
  }

  async function requestOtpFlow() {
    const data = await apiFetch<{ message: string; resendAfterSeconds?: number }>("/auth/phone/request-otp", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
    setStep("otp");
    setResendIn(data.resendAfterSeconds ?? 60);
    push("Verification code sent", "success");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // Temporary bypass: when SMS provider is not configured, backend allows direct phone sign-in.
      // Once provider is configured (SMS_PROVIDER != none and bypass disabled), this returns an error and we fall back to OTP.
      try {
        const data = await apiFetch<{ user: { role: string } }>("/auth/phone/continue", {
          method: "POST",
          body: JSON.stringify({ phone }),
        });
        push("Welcome to Bijou Caffe", "success");
        goToCustomer(nextPathRef.current, data.user.role);
        return;
      } catch (err) {
        const msg = err instanceof ApiClientError ? err.message : "";
        const shouldFallbackToOtp = err instanceof ApiClientError && (err.status === 400 || err.status === 403) && /otp|verification/i.test(msg);
        if (!shouldFallbackToOtp) throw err;
      }

      await requestOtpFlow();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not continue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: { role: string } }>("/auth/phone/verify-otp", {
        method: "POST",
        body: JSON.stringify({ phone, code }),
      });
      push("Welcome to Bijou Caffe", "success");
      goToCustomer(nextPathRef.current, data.user.role);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center px-4 py-8 sm:px-6" style={{ minHeight: "100svh" }}>
      <Image src="/media/Discover%20the%20best%20of%20Bijou%20with%20our%20top%203%20signature%20meals!Diamonds%20on%20your%20plate.Call%200530542266.jpg" alt="" fill priority className="object-cover object-center" sizes="100vw" />
      <div className="absolute inset-0 bg-black/45" />

      <div className="relative z-10 w-full max-w-[400px] rounded-[24px] bg-white px-6 py-7 shadow-[0_12px_40px_rgba(0,0,0,0.18)] sm:px-7 sm:py-8">
        <div className="flex flex-col items-center text-center">
          <Image src="/assets/bjlogoblack.png" alt="Bijou Caffe" width={132} height={132} priority className="h-[84px] w-[84px] object-contain sm:h-[96px] sm:w-[96px]" />
          {step === "otp" && (
            <h1 className="mt-4 font-display text-[1.75rem] leading-[1.05] tracking-[0.01em] text-[#080808] sm:text-[1.9rem]">
              Verify your code
            </h1>
          )}
          <p className="mt-2 max-w-[280px] text-[14px] leading-6 text-[#35200F]/70">
            {step === "phone" ? "Enter your phone number to sign in." : `Enter the 6-digit code sent to ${phone}.`}
          </p>
        </div>

        {step === "phone" ? (
          <form className="mt-5 space-y-3.5" onSubmit={onSubmit}>
            <div>
              <label htmlFor="phone" className="block text-[12px] font-medium text-[#35200F]/75">Phone number</label>
              <div className="mt-2 flex items-stretch overflow-hidden rounded-xl border border-black/10 bg-[#FAFAFA] focus-within:border-[#7ACD5D] focus-within:ring-2 focus-within:ring-[#7ACD5D]/15">
                <div className="flex items-center border-r border-black/10 px-4 text-[14px] font-medium text-[#080808]">+233</div>
                <input id="phone" name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="XX XXX XXXX" className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-[15px] text-[#080808] placeholder:text-[#35200F]/30 outline-none" />
              </div>
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" disabled={loading || !phone.trim()} className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#7ACD5D] px-5 py-3 text-[15px] font-semibold text-[#080808] transition hover:bg-[#8AD96E] disabled:cursor-not-allowed disabled:opacity-55">
              {loading ? "Continuing..." : "Continue"}
            </button>

            <p className="text-center text-[13px] text-[#35200F]/60">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold text-[#080808] underline-offset-4 hover:underline">
                Sign up
              </Link>
            </p>
          </form>
        ) : (
          <form className="mt-5 space-y-3.5" onSubmit={verifyOtp}>
            <div>
              <label htmlFor="code" className="block text-[12px] font-medium text-[#35200F]/75">Verification code</label>
              <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required placeholder="000000" className="mt-2 w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-4 py-3.5 text-[15px] tracking-[0.24em] text-[#080808] placeholder:text-[#35200F]/30 outline-none transition focus:border-[#7ACD5D] focus:ring-2 focus:ring-[#7ACD5D]/15" />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" disabled={loading || code.length !== 6} className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#7ACD5D] px-5 py-3 text-[15px] font-semibold text-[#080808] transition hover:bg-[#8AD96E] disabled:cursor-not-allowed disabled:opacity-55">
              {loading ? "Verifying..." : "Continue"}
            </button>
            <div className="flex items-center justify-between gap-4 text-[12px]">
              <button type="button" onClick={() => { setStep("phone"); setCode(""); setError(null); }} className="text-[#35200F]/60 transition hover:text-[#080808]">Change number</button>
              <button type="button" disabled={resendIn > 0 || loading} onClick={() => { setError(null); setLoading(true); requestOtpFlow().catch((err) => setError(err instanceof ApiClientError ? err.message : "Could not resend code")).finally(() => setLoading(false)); }} className="font-medium text-[#4f8a3a] transition hover:text-[#3f7030] disabled:cursor-not-allowed disabled:text-[#35200F]/35">
                {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
