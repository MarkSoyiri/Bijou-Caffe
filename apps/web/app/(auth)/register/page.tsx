"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

function safeNextPath(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  // Some browsers normalise "/\evil.com" to "//evil.com"; reject backslashes
  // and control characters so `next` can never leave the site.
  if (/[\\\u0000-\u001F\u007F]/.test(value)) return null;
  return value;
}

export default function RegisterPage() {
  const router = useRouter();
  const { push } = useToast();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setNextPath(safeNextPath(new URLSearchParams(window.location.search).get("next")));
  }, []);

  function set(key: string, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/auth/register", { method: "POST", body: JSON.stringify(form) });
      push("Account created", "success");
      router.push(nextPath || "/account");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  const fieldClass = "!rounded-xl border-brand-black/10 !bg-[#FAFAFA] focus:!border-accent/40 focus:!ring-accent/10";

  return (
    <CustomerAuthLayout
      eyebrow="Create account"
      title="Join Bijou."
      subtitle="Create your account for faster ordering and saved details."
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Full name"
          name="fullName"
          value={form.fullName}
          onChange={(event) => set("fullName", event.target.value)}
          required
          autoComplete="name"
          placeholder="Your full name"
          className={fieldClass}
        />
        <Input
          label="Email address"
          name="email"
          type="email"
          value={form.email}
          onChange={(event) => set("email", event.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={fieldClass}
        />
        <Input
          label="Phone number"
          name="phone"
          type="tel"
          value={form.phone}
          onChange={(event) => set("phone", event.target.value)}
          required
          autoComplete="tel"
          placeholder="024 000 0000"
          className={fieldClass}
        />
        <div>
          <Input
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={(event) => set("password", event.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Create a password"
            className={fieldClass}
          />
          <p className="mt-1.5 text-[11px] text-muted">At least 8 characters.</p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full !rounded-xl !bg-accent text-white !shadow-[0_16px_36px_-18px_rgba(102,139,83,0.55)] hover:!bg-accent-deep"
          disabled={loading}
        >
          {loading ? "Creating account..." : "Create Account"} {!loading && <ArrowRight size={16} />}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className="font-semibold text-accent transition hover:text-accent-deep">
          Sign in
        </Link>
      </p>
    </CustomerAuthLayout>
  );
}