"use client";

import type { ReactNode } from "react";

export const RIDER_GREEN = "#7ACD5D";

export type DeliveryStatus =
  | "PENDING_ASSIGNMENT"
  | "ASSIGNED"
  | "ACCEPTED"
  | "RIDER_ARRIVED"
  | "COLLECTED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED"
  | string;

export const STATUS_META: Record<string, { label: string; tone: "amber" | "blue" | "green" | "red" | "slate"; step: number }> = {
  PENDING_ASSIGNMENT: { label: "Pending assignment", tone: "amber", step: 0 },
  ASSIGNED: { label: "New assignment", tone: "amber", step: 1 },
  ACCEPTED: { label: "Accepted", tone: "blue", step: 2 },
  RIDER_ARRIVED: { label: "At cafe", tone: "blue", step: 3 },
  COLLECTED: { label: "Collected", tone: "blue", step: 4 },
  OUT_FOR_DELIVERY: { label: "Out for delivery", tone: "blue", step: 5 },
  DELIVERED: { label: "Delivered", tone: "green", step: 6 },
  FAILED: { label: "Failed", tone: "red", step: 6 },
  CANCELLED: { label: "Cancelled", tone: "slate", step: 6 },
};

export function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status.replace(/_/g, " ").toLowerCase(), tone: "slate" as const, step: 0 };
}

export function statusToneClasses(tone: "amber" | "blue" | "green" | "red" | "slate") {
  switch (tone) {
    case "amber": return "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80";
    case "blue": return "bg-[#F2F8EE] text-[#3E6A2F] ring-1 ring-[#7ACD5D]/25";
    case "green": return "bg-[#EEF8E8] text-[#2F6B1F] ring-1 ring-[#7ACD5D]/30";
    case "red": return "bg-red-50 text-red-700 ring-1 ring-red-200/80";
    default: return "bg-black/[0.04] text-brand-black/65 ring-1 ring-black/10";
  }
}

export function StatusBadge({ status }: { status: string }) {
  const m = statusMeta(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${statusToneClasses(m.tone)}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.tone === "green" ? "bg-[#7ACD5D]" : m.tone === "amber" ? "bg-amber-500" : m.tone === "red" ? "bg-red-500" : m.tone === "blue" ? "bg-[#7ACD5D]" : "bg-black/30"}`} />
      {m.label}
    </span>
  );
}

export const DELIVERY_STEPS = [
  { key: "ASSIGNED", label: "Assigned" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "RIDER_ARRIVED", label: "At cafe" },
  { key: "COLLECTED", label: "Collected" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

export function stepIndexForStatus(status: string): number {
  const idx = DELIVERY_STEPS.findIndex((s) => s.key === status);
  if (idx >= 0) return idx;
  if (status === "FAILED" || status === "CANCELLED") return 5;
  if (status === "PENDING_ASSIGNMENT") return -1;
  return 0;
}

export function DeliveryProgress({ status }: { status: string }) {
  const current = stepIndexForStatus(status);
  const failed = status === "FAILED";
  const cancelled = status === "CANCELLED";
  return (
    <div className="pt-1">
      <div className="flex items-center gap-1.5">
        {DELIVERY_STEPS.map((step, i) => {
          const done = i < current || (i === current && status === "DELIVERED");
          const active = i === current && status !== "DELIVERED";
          return (
            <div key={step.key} className="flex-1">
              <div className={`h-1.5 rounded-full transition-all ${done ? "bg-[#7ACD5D]" : active ? (failed ? "bg-red-400" : cancelled ? "bg-black/20" : "bg-[#7ACD5D]/55") : "bg-black/[0.07]"}`} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] tracking-[0.01em] text-brand-black/35">
        <span>Assigned</span>
        <span className={failed ? "text-red-500 font-medium" : cancelled ? "text-brand-black/45 font-medium" : current >= 5 ? "text-[#4f8f37] font-medium" : ""}>
          {failed ? "Failed" : cancelled ? "Cancelled" : "Delivered"}
        </span>
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub, icon }: { label: string; value: string | number; sub?: string; icon: ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/[0.07] bg-white p-4 shadow-[0_1px_2px_rgba(8,8,8,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.02em] text-brand-black/45">{label}</p>
          <p className="mt-2 font-display text-[2rem] leading-none tracking-[0.01em] text-brand-black">{value}</p>
          {sub ? <p className="mt-2 text-[11px] text-brand-black/40">{sub}</p> : null}
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F8F1] text-[#5E9E45]">
          {icon}
        </div>
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-black/[0.06] ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#111] p-5">
        <Skeleton className="h-3 w-24 bg-white/10" />
        <Skeleton className="mt-3 h-8 w-40 bg-white/10" />
        <Skeleton className="mt-4 h-10 w-full bg-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-black/[0.07] bg-white p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-12" />
          </div>
        ))}
      </div>
      <Skeleton className="h-4 w-32" />
      <div className="rounded-2xl border border-black/[0.07] bg-white p-4 space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-16 w-full" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-black/[0.07] bg-white p-4 space-y-3">
          <div className="flex justify-between gap-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-5 w-20 rounded-full" /></div>
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, message, icon }: { title: string; message: string; icon?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-10 text-center">
      {icon ? <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F8F1] text-[#5E9E45]">{icon}</div> : null}
      <p className="font-display text-2xl tracking-[0.01em] text-brand-black">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-brand-black/50">{message}</p>
    </div>
  );
}

export function formatClock(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function isToday(iso?: string | null) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

export function relativeDay(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.getFullYear() === yesterday.getFullYear() && d.getMonth() === yesterday.getMonth() && d.getDate() === yesterday.getDate();
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
