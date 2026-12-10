"use client";

import type { ReactNode } from "react";

export function AdminPage({
  title,
  eyebrow = "Admin",
  description,
  actions,
  children,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-full bg-[#F4F4EF]">
      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-black/[0.07] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-black/40">{eyebrow}</p>
            <h1 className="mt-2 font-display text-[2rem] leading-[0.95] tracking-[0.01em] text-brand-black sm:text-[2.35rem]">{title}</h1>
            {description ? <p className="mt-2 max-w-2xl text-[13px] leading-6 text-brand-black/55">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "green" | "dark";
}) {
  const cls =
    tone === "dark"
      ? "bg-[#111111] border-[#111111] text-white"
      : tone === "green"
        ? "bg-[#F3F9F0] border-[#DCEAD6] text-brand-black"
        : "bg-white border-black/[0.08] text-brand-black";
  const labelCls = tone === "dark" ? "text-white/50" : "text-brand-black/45";
  const hintCls = tone === "dark" ? "text-white/45" : "text-brand-black/45";
  const iconCls = tone === "dark" ? "bg-white/10 text-[#7ACD5D]" : "bg-[#F4F4EF] text-brand-black/55";
  return (
    <div className={"rounded-2xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] " + cls}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={"text-[10px] font-semibold uppercase tracking-[0.18em] " + labelCls}>{label}</p>
          <p className="mt-2.5 font-display text-[2rem] leading-none tracking-[0.01em]">{value}</p>
          {hint ? <p className={"mt-2 text-[11px] leading-5 " + hintCls}>{hint}</p> : null}
        </div>
        {icon ? <span className={"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " + iconCls}>{icon}</span> : null}
      </div>
    </div>
  );
}

export function Panel({ title, description, actions, children, className = "" }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={"rounded-2xl border border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] " + className}>
      {(title || description || actions) ? (
        <div className="flex flex-col gap-3 border-b border-black/[0.06] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div>
            {title ? <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-brand-black">{title}</h2> : null}
            {description ? <p className="mt-1 text-[12px] leading-5 text-brand-black/50">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" | "dark" }) {
  const cls = {
    neutral: "bg-black/[0.04] text-brand-black/70 ring-black/10",
    green: "bg-[#EEF7E8] text-[#3F6A33] ring-[#7ACD5D]/25",
    amber: "bg-[#FFF8E7] text-[#8A5A12] ring-[#E9D18A]/60",
    red: "bg-[#FDECEC] text-[#A33A3A] ring-[#F2CACA]",
    blue: "bg-[#EFF5FF] text-[#3E5F97] ring-[#D7E4F8]",
    dark: "bg-[#111111] text-white ring-[#111111]",
  }[tone];
  return <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset " + cls}>{children}</span>;
}

export function statusTone(status: string): "neutral" | "green" | "amber" | "red" | "blue" | "dark" {
  const s = status.toUpperCase();
  if (["COMPLETED", "DELIVERED", "SUCCESS", "PAID", "ACTIVE", "CONFIRMED", "RESOLVED"].includes(s)) return "green";
  if (["CANCELLED", "FAILED", "DELIVERY_FAILED", "EXPIRED", "REJECTED", "NO_SHOW", "SUSPENDED"].includes(s)) return "red";
  if (["PENDING", "PENDING_PAYMENT", "AWAITING_CONFIRMATION", "PROCESSING", "PREPARING", "IN_PROGRESS", "PENDING_APPROVAL", "DRAFT"].includes(s)) return "amber";
  if (["READY_FOR_COLLECTION", "READY_FOR_PICKUP", "RIDER_ASSIGNED", "RIDER_ACCEPTED", "OUT_FOR_DELIVERY", "COLLECTED"].includes(s)) return "blue";
  return "neutral";
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-black/10 bg-[#FAFAF8] px-5 py-10 text-center">
      <p className="text-sm font-medium text-brand-black/65">{title}</p>
      {description ? <p className="mt-1 text-[12px] leading-5 text-brand-black/40">{description}</p> : null}
    </div>
  );
}
