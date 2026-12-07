import Link from "next/link";
import { CustomerAuthLayout } from "@/components/layout/customer-auth-layout";

export const metadata = {
  title: "Password help | Bijou Caffe",
};

export default function ForgotPasswordPage() {
  return (
    <CustomerAuthLayout
      eyebrow="Account help"
      title="Forgot password?"
      subtitle="We're here to help you get back into your account."
    >
      <div className="space-y-4 text-[14px] leading-6 text-muted">
        <p>
          Automated password reset emails aren&apos;t available yet. If you need to reset your
          password, contact the Bijou team and we&apos;ll verify your account and help you set a new
          one.
        </p>
        <div className="rounded-xl border border-brand-black/10 bg-[#FAFAFA] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/50">Fastest way</p>
          <p className="mt-1 text-brand-black">
            Use the contact page and include the email address on your account. We respond during
            opening hours.
          </p>
        </div>
        <div className="flex flex-col gap-3 pt-1 sm:flex-row">
          <Link
            href="/contact"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-accent"
          >
            Contact support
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
