"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
    } catch (err) {
      // Keep response generic on success path; only show real transport/validation issues.
      if (err instanceof ApiClientError && err.status === 429) {
        setError("Too many requests. Please wait a moment and try again.");
      } else if (err instanceof ApiClientError && err.status === 400) {
        setError(err.message || "Please enter a valid email address.");
      } else {
        setError("We couldn't process your request right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const fieldClass = "!rounded-xl border-brand-black/10 !bg-[#FAFAFA] focus:!border-accent/40 focus:!ring-accent/10";

  return (
    <CustomerAuthLayout
      eyebrow="Account help"
      title="Reset your password."
      subtitle="Enter the email address on your account and we'll send a reset link if it exists."
    >
      {submitted ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-brand-black/10 bg-[#FAFAFA] px-5 py-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
              <MailCheck size={22} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-brand-black">Check your email</h2>
            <p className="mt-2 text-[14px] leading-6 text-muted">
              If an account with that email exists, a password reset link has been sent.
              The link expires in 30 minutes.
            </p>
          </div>
          <p className="text-center text-[13px] leading-6 text-muted">
            Didn&apos;t receive an email? Check your spam folder or confirm you used the correct address.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => { setSubmitted(false); setError(null); }}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-brand-black/15 px-5 text-sm font-semibold text-brand-black transition hover:bg-white"
            >
              Use a different email
            </button>
            <Link
              href="/login"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-accent"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          <Input
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={fieldClass}
          />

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
            {loading ? "Sending reset link..." : "Send reset link"}
          </Button>

          <p className="text-center text-sm text-muted">
            Remembered your password?{" "}
            <Link href="/login" className="font-semibold text-accent transition hover:text-accent-deep">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </CustomerAuthLayout>
  );
}
