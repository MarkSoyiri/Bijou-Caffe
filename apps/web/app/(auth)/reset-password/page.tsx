"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, TriangleAlert } from "lucide-react";
import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiClientError } from "@/lib/api";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function validate() {
      if (!token || token.length < 16) {
        if (!cancelled) { setTokenValid(false); setChecking(false); }
        return;
      }
      try {
        const data = await apiFetch<{ valid: boolean }>(`/auth/reset-password/validate?token=${encodeURIComponent(token)}`);
        if (!cancelled) setTokenValid(Boolean(data.valid));
      } catch {
        if (!cancelled) setTokenValid(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    }
    void validate();
    return () => { cancelled = true; };
  }, [token]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setSuccess(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429) setError("Too many attempts. Please wait a moment and try again.");
        else setError(err.message || "This reset link is invalid or has expired.");
        if (err.status === 400) setTokenValid(false);
      } else {
        setError("We couldn't reset your password right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const fieldClass = "!rounded-xl border-brand-black/10 !bg-[#FAFAFA] focus:!border-accent/40 focus:!ring-accent/10";

  if (checking) {
    return (
      <CustomerAuthLayout eyebrow="Account help" title="Checking reset link..." subtitle="Please wait a moment.">
        <div className="py-6 text-center text-sm text-muted">Validating your reset link...</div>
      </CustomerAuthLayout>
    );
  }

  if (success) {
    return (
      <CustomerAuthLayout eyebrow="Password updated" title="You're all set." subtitle="Your password has been reset successfully.">
        <div className="space-y-5">
          <div className="rounded-2xl border border-brand-black/10 bg-[#FAFAFA] px-5 py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
              <CheckCircle2 size={22} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-brand-black">Password reset complete</h2>
            <p className="mt-2 text-[14px] leading-6 text-muted">
              For your security, active sessions were signed out. Please sign in with your new password.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-accent"
          >
            Continue to sign in
          </Link>
        </div>
      </CustomerAuthLayout>
    );
  }

  if (!tokenValid) {
    return (
      <CustomerAuthLayout eyebrow="Account help" title="Reset link unavailable." subtitle="This password reset link is invalid or has expired.">
        <div className="space-y-5">
          <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-red-600">
              <TriangleAlert size={22} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-brand-black">Link expired or already used</h2>
            <p className="mt-2 text-[14px] leading-6 text-muted">
              For security, reset links expire and can only be used once. Request a new link to continue.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/forgot-password"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-accent"
            >
              Request new link
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-brand-black/15 px-5 text-sm font-semibold text-brand-black transition hover:bg-white"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      </CustomerAuthLayout>
    );
  }

  return (
    <CustomerAuthLayout
      eyebrow="Account help"
      title="Set a new password."
      subtitle="Choose a strong password you haven't used before on this account."
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="space-y-2">
          <label className="block text-[12px] font-semibold uppercase tracking-[0.14em] text-brand-black/70" htmlFor="password">
            New password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className={`w-full rounded-xl border border-brand-black/10 bg-[#FAFAFA] px-4 py-3 pr-12 text-sm text-brand-black outline-none transition focus:border-accent/40 focus:ring-4 focus:ring-accent/10 ${fieldClass}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-black/45 hover:text-brand-black"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[12px] font-semibold uppercase tracking-[0.14em] text-brand-black/70" htmlFor="confirmPassword">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              className={`w-full rounded-xl border border-brand-black/10 bg-[#FAFAFA] px-4 py-3 pr-12 text-sm text-brand-black outline-none transition focus:border-accent/40 focus:ring-4 focus:ring-accent/10 ${fieldClass}`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-black/45 hover:text-brand-black"
              aria-label={showConfirm ? "Hide password confirmation" : "Show password confirmation"}
            >
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <p className="text-[12px] leading-5 text-muted">Use at least 8 characters. For better security, use a mix of letters, numbers, and symbols.</p>

        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full !rounded-xl !bg-brand-black text-white !shadow-[0_16px_36px_-18px_rgba(8,8,8,0.45)] hover:!bg-accent"
          disabled={loading}
        >
          {loading ? "Resetting password..." : "Reset password"}
        </Button>

        <p className="text-center text-sm text-muted">
          <Link href="/login" className="font-semibold text-accent transition hover:text-accent-deep">
            Back to sign in
          </Link>
        </p>
      </form>
    </CustomerAuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <CustomerAuthLayout eyebrow="Account help" title="Reset password" subtitle="Loading...">
        <div className="py-6 text-center text-sm text-muted">Loading...</div>
      </CustomerAuthLayout>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
