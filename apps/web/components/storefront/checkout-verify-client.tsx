"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { formatGhs } from "@/lib/format";
import type { Order } from "@bijou/shared";

type ViewState = "loading" | "success" | "pending" | "failed" | "error";

export function CheckoutVerifyClient() {
  const params = useSearchParams();
  const reference = params.get("reference") || params.get("trxref") || "";
  const [state, setState] = useState<ViewState>("loading");
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState<string>("Verifying your payment...");
  const [retrying, setRetrying] = useState(false);
  const [retryPhone, setRetryPhone] = useState("");
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) {
      setState("error");
      setMessage("Missing payment reference.");
      return;
    }

    let active = true;
    let attempts = 0;
    const maxAttempts = 6;

    async function verify() {
      try {
        const data = await apiFetch<{ order: Order; verified: boolean }>(`/orders/verify?reference=${encodeURIComponent(reference)}`);
        if (!active) return;
        setOrder(data.order);
        if (data.verified || data.order.payment.status === "SUCCESS") {
          setState("success");
          setMessage("Payment confirmed. Your order has been received.");
          return;
        }
        if (data.order.payment.status === "FAILED" || data.order.payment.status === "ABANDONED") {
          setState("failed");
          setMessage("Your payment wasn't completed. Your order is still saved, and you can try again.");
          return;
        }
        attempts += 1;
        if (attempts < maxAttempts) {
          setState("pending");
          setMessage("Payment is pending confirmation. We'll keep checking...");
          setTimeout(verify, 2500);
        } else {
          setState("pending");
          setMessage("Payment is still pending. You can retry payment or refresh this page shortly.");
        }
      } catch (err) {
        if (!active) return;
        setState("error");
        setMessage(err instanceof ApiClientError ? err.message : "Unable to verify payment.");
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [reference]);

  async function retryPayment(phoneOverride?: string) {
    if (!order || retrying) return;
    setRetrying(true);
    setRetryError(null);
    try {
      const body = phoneOverride || retryPhone ? { phone: (phoneOverride || retryPhone).trim() } : {};
      const data = await apiFetch<{ order: Order; authorizationUrl: string | null }>(
        `/orders/${encodeURIComponent(order.reference)}/retry-payment`,
        { method: "POST", body: JSON.stringify(body) },
      );
      setOrder(data.order);
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setRetryError("Unable to start payment retry. Please try again.");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 403) {
        setShowPhonePrompt(true);
        setRetryError("Enter the phone number used for this order to retry payment.");
      } else {
        setRetryError(err instanceof ApiClientError ? err.message : "Unable to retry payment.");
      }
    } finally {
      setRetrying(false);
    }
  }

  const canRetry = !!order && order.payment.status !== "SUCCESS" && order.orderStatus === "PENDING_PAYMENT";
  const icon =
    state === "success" ? <CheckCircle2 size={28} className="text-forest" /> :
    state === "pending" || state === "loading" ? <Clock3 size={28} className="text-amber-600" /> :
    <XCircle size={28} className="text-red-600" />;

  return (
    <div className="container-bijou pb-16 pt-10 sm:pt-14">
      <div className="mx-auto max-w-2xl surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream">
            {state === "loading" ? <Loader2 size={24} className="animate-spin text-forest" /> : icon}
          </span>
          <div>
            <p className="eyebrow">Payment status</p>
            <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">
              {state === "success" ? "Order confirmed." : state === "pending" ? "Payment pending." : state === "failed" ? "Payment not completed." : "Checking payment."}
            </h1>
          </div>
        </div>

        <p className="mt-5 text-[15px] leading-7 text-espresso/70">{message}</p>

        {order && (
          <div className="mt-6 rounded-2xl border border-line bg-cream/30 p-4 sm:p-5">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div><p className="text-espresso/50">Order reference</p><p className="font-semibold text-ink">{order.reference}</p></div>
              <div><p className="text-espresso/50">Payment reference</p><p className="font-semibold text-ink">{order.payment.reference}</p></div>
              <div><p className="text-espresso/50">Payment status</p><p className="font-semibold text-ink">{order.payment.status}</p></div>
              <div><p className="text-espresso/50">Amount due</p><p className="font-semibold text-ink">{formatGhs(order.totalPesewas)}</p></div>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso/45">Items</p>
              <div className="mt-2 space-y-2">
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-espresso/70"><span className="font-semibold text-ink">{item.quantity}x</span> {item.name}</span>
                    <span className="font-medium text-ink">{formatGhs(item.finalLineTotalPesewas)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {canRetry && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-sm text-espresso/80">Your payment wasn&apos;t completed. Your order is still saved, and you can try again.</p>
            {showPhonePrompt && (
              <div className="mt-3">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/50">Phone number used for this order</label>
                <input value={retryPhone} onChange={(e) => setRetryPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" placeholder="e.g. 0500000000" />
              </div>
            )}
            {retryError && <p className="mt-2 text-sm text-red-600">{retryError}</p>}
            <button type="button" onClick={() => retryPayment()} disabled={retrying} className="mt-3 inline-flex items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream-light transition hover:bg-forest-deep disabled:opacity-60">
              {retrying ? "Starting payment..." : "Retry Payment"}
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {order && (
            <Link
              href={`/tracking/${encodeURIComponent(order.reference)}`}
              className={`inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition ${
                state === "success"
                  ? "bg-forest text-cream-light hover:bg-forest-deep"
                  : "border border-line text-ink hover:bg-cream"
              }`}
            >
              Track order
            </Link>
          )}
          <Link href="/" className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:bg-cream">
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
