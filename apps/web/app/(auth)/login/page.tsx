"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

declare global {
  interface Window {
    google?: any;
  }
}

function safeNextPath(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  // Some browsers normalise "/\evil.com" to "//evil.com"; reject backslashes
  // and control characters so `next` can never leave the site.
  if (/[\\\u0000-\u001F\u007F]/.test(value)) return null;
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [nextPath, setNextPath] = useState<string | null>(null);
  const nextPathRef = useRef<string | null>(null);
  const routerRef = useRef(router);
  const pushRef = useRef(push);

  useEffect(() => {
    routerRef.current = router;
    pushRef.current = push;
  }, [router, push]);

  useEffect(() => {
    const n = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    setNextPath(n);
    nextPathRef.current = n;
  }, []);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let cancelled = false;

    function handleGoogleCredential(response: any) {
      const credential = response?.credential;
      if (!credential || cancelled) return;
      setError(null);
      setLoading(true);
      apiFetch<{ user: { role: string } }>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      })
        .then((data) => {
          if (cancelled) return;
          pushRef.current("Signed in successfully", "success");
          const role = data.user.role;
          const dest = nextPathRef.current;
          let target = dest || "/account";
          if (dest && role === "CUSTOMER") target = dest;
          else if (role === "RIDER") target = "/rider/dashboard";
          else if (role === "ADMIN" || role === "MANAGER" || role === "KITCHEN_STAFF") target = "/admin/dashboard";
          window.location.assign(target);
        })
        .catch((err) => {
          if (cancelled) return;
          setError(err instanceof ApiClientError ? err.message : "Google sign-in failed");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    function initGoogle() {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        googleBtnRef.current.innerHTML = "";
        const btnWidth = Math.min(340, Math.floor((googleBtnRef.current.parentElement?.clientWidth || 340)));
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          width: btnWidth,
          text: "continue_with",
        });
        setGoogleReady(true);
      } catch {
        // Keep the form usable; user can still sign in with email/password.
        setGoogleReady(false);
      }
    }

    const existing = document.querySelector('script[data-google-gsi="true"]') as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.accounts?.id) initGoogle();
      else existing.addEventListener("load", initGoogle);
      return () => {
        cancelled = true;
        existing.removeEventListener("load", initGoogle);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = "true";
    script.onload = initGoogle;
    document.head.appendChild(script);
    return () => {
      cancelled = true;
      script.onload = null;
    };
  }, [googleClientId]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: { role: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      push("Signed in successfully", "success");
      const role = data.user.role;
      let target = nextPath || "/account";
      if (nextPath && role === "CUSTOMER") target = nextPath;
      else if (role === "RIDER") target = "/rider/dashboard";
      else if (role === "ADMIN" || role === "MANAGER" || role === "KITCHEN_STAFF") target = "/admin/dashboard";
      window.location.assign(target);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  const fieldClass = "!rounded-xl border-brand-black/10 !bg-[#FAFAFA] focus:!border-accent/40 focus:!ring-accent/10";

  return (
    <CustomerAuthLayout
      eyebrow="Welcome back"
      title="Sign in to Bijou."
    >
      <form className="space-y-3.5" onSubmit={onSubmit}>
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

        <div className="space-y-2">
          <Input
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            className={fieldClass}
          />
          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-[12px] font-semibold text-accent transition hover:text-accent-deep">
              Forgot password?
            </Link>
          </div>
        </div>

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
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      {googleClientId && (
        <>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-brand-black/10" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Or</span>
            <div className="h-px flex-1 bg-brand-black/10" />
          </div>
          <div className="flex justify-center overflow-hidden">
            <div ref={googleBtnRef} className="min-h-[44px] max-w-full" />
          </div>
          {!googleReady && <p className="mt-2 text-center text-xs text-muted">Loading Google sign-in...</p>}
        </>
      )}

      <p className="mt-4 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"} className="font-semibold text-accent transition hover:text-accent-deep">
          Create an account
        </Link>
      </p>
    </CustomerAuthLayout>
  );
}
