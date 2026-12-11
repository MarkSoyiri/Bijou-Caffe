"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getNotifySoundEnabled, installNotifyAudioUnlock, playNotifySound, setNotifySoundEnabled, showBrowserNotification } from "@/lib/notify-sound";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard, ShoppingBag, ChefHat, UtensilsCrossed, Tags, Sparkles, CalendarDays,
  BookUser, CreditCard, Bike, Truck, Users, Settings, LogOut, Menu, X, ScrollText, BadgePercent, BarChart3, Radio, Mail, Bell, ChevronLeft, ChevronRight, ExternalLink
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StaffNotificationBell } from "@/components/notifications/staff-notification-bell";

type AuthUser = { id: string; fullName: string; email: string; role: string };

const NAV = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["ADMIN", "MANAGER"], group: "Operations" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, roles: ["ADMIN", "MANAGER"], group: "Operations" },
  { href: "/admin/kitchen", label: "Kitchen", icon: ChefHat, roles: ["ADMIN", "MANAGER", "KITCHEN_STAFF"], group: "Operations" },
  { href: "/admin/reservations", label: "Reservations", icon: BookUser, roles: ["ADMIN", "MANAGER"], group: "Operations" },
  { href: "/admin/products", label: "Menu", icon: UtensilsCrossed, roles: ["ADMIN", "MANAGER"], group: "Catalogue" },
  { href: "/admin/categories", label: "Categories", icon: Tags, roles: ["ADMIN", "MANAGER"], group: "Catalogue" },
  { href: "/admin/signature", label: "Signature", icon: Sparkles, roles: ["ADMIN", "MANAGER"], group: "Catalogue" },
  { href: "/admin/promotions", label: "Promotions", icon: BadgePercent, roles: ["ADMIN", "MANAGER"], group: "Catalogue" },
  { href: "/admin/events", label: "Events", icon: CalendarDays, roles: ["ADMIN", "MANAGER"], group: "Catalogue" },
  { href: "/admin/customers", label: "Customers", icon: Users, roles: ["ADMIN", "MANAGER"], group: "People" },
  { href: "/admin/contact-messages", label: "Messages", icon: Mail, roles: ["ADMIN", "MANAGER"], group: "People" },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, roles: ["ADMIN", "MANAGER"], group: "People" },
  { href: "/admin/staff", label: "Staff", icon: Users, roles: ["ADMIN"], group: "People" },
  { href: "/admin/finance", label: "Finance", icon: BarChart3, roles: ["ADMIN", "MANAGER"], group: "Finance" },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, roles: ["ADMIN"], group: "Finance" },
  { href: "/admin/riders", label: "Riders", icon: Bike, roles: ["ADMIN", "MANAGER"], group: "Delivery" },
  { href: "/admin/dispatch", label: "Dispatch", icon: Radio, roles: ["ADMIN", "MANAGER"], group: "Delivery" },
  { href: "/admin/deliveries", label: "Deliveries", icon: Truck, roles: ["ADMIN", "MANAGER"], group: "Delivery" },
  { href: "/admin/audit-logs", label: "Audit logs", icon: ScrollText, roles: ["ADMIN"], group: "System" },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["ADMIN", "MANAGER"], group: "System" },
];

const GROUP_ORDER = ["Operations", "Catalogue", "People", "Finance", "Delivery", "System"];

function storefrontUrl() {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (typeof window !== "undefined") return window.location.origin;
  return "/";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const [orderPulse, setOrderPulse] = useState(false);
  const [orderToast, setOrderToast] = useState<{ reference: string } | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => getNotifySoundEnabled("admin"));
  const seenOrderRef = useRef<string | null>(null);
  const initializedOrders = useRef(false);

  useEffect(() => { setNotifySoundEnabled("admin", soundOn); }, [soundOn]);
  useEffect(() => installNotifyAudioUnlock(), []);

  useEffect(() => {
    try { setCollapsed(window.localStorage.getItem("bijou-admin-collapsed") === "1"); } catch {}
  }, []);

  useEffect(() => {
    apiFetch<{ user: AuthUser }>("/admin/me")
      .then((d) => setUser(d.user))
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // Poll for new orders requiring admin attention (AWAITING_CONFIRMATION). Source of truth: backend summary.
  useEffect(() => {
    if (!user || !["ADMIN", "MANAGER"].includes(user.role)) return;
    let cancelled = false;

    async function poll() {
      try {
        const data = await apiFetch<any>("/admin/orders?status=AWAITING_CONFIRMATION&limit=1&sort=newest&page=1");
        if (cancelled) return;
        const count = Number(data?.summary?.awaitingConfirmation ?? 0);
        const latestRef = data?.orders?.[0]?.reference ? String(data.orders[0].reference) : null;
        setNewOrderCount(count);

        if (!initializedOrders.current) {
          initializedOrders.current = true;
          seenOrderRef.current = latestRef;
          return;
        }

        if (latestRef && latestRef !== seenOrderRef.current) {
          // Genuine new order arrived (newest awaiting-confirmation reference changed).
          seenOrderRef.current = latestRef;
          setOrderPulse(true);
          setOrderToast({ reference: latestRef });
          if (getNotifySoundEnabled("admin")) void playNotifySound("admin");
          void showBrowserNotification("New order received", {
            body: `Order ${latestRef} is awaiting confirmation.`,
            tag: `bijou-admin-order-${latestRef}`,
            url: `/admin/orders?ref=${encodeURIComponent(latestRef)}`,
          });
          window.setTimeout(() => setOrderPulse(false), 1800);
          window.setTimeout(() => setOrderToast((cur) => (cur?.reference === latestRef ? null : cur)), 7000);
        } else if (latestRef) {
          seenOrderRef.current = latestRef;
        }
      } catch {
        // Do not break the shell if the count request fails.
      }
    }

    void poll();
    const t = window.setInterval(() => { void poll(); }, 25000);
    return () => { cancelled = true; window.clearInterval(t); };
  }, [user]);

  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v;
      try { window.localStorage.setItem("bijou-admin-collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  }

  async function logout() {
    try { await apiFetch("/auth/logout", { method: "POST" }); } catch {}
    router.push("/admin/login");
  }

  const items = NAV.filter((n) => !user || n.roles.includes(user.role));
  const groups = GROUP_ORDER.map((g) => ({ name: g, items: items.filter((i) => i.group === g) })).filter((g) => g.items.length > 0);
  const desktopWidth = collapsed ? "md:grid-cols-[84px_1fr]" : "md:grid-cols-[272px_1fr]";
  const canSeeOrders = !!user && ["ADMIN", "MANAGER"].includes(user.role);

  return (
    <div className="admin-theme min-h-screen bg-[#F4F4EF] text-brand-black">
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-black/10 bg-[#FBFBF8]/95 px-4 py-3 backdrop-blur">
        <div className="min-w-0">
          <div className="font-display text-xl leading-none text-brand-black">Bijou <span className="text-[#6FAF54]">Admin</span></div>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-brand-black/40">Operations</p>
        </div>
        <div className="flex items-center gap-2">
          {user && <StaffNotificationBell scope={user.role === "KITCHEN_STAFF" ? "kitchen" : "admin"} href="/admin/notifications" />}
          <button onClick={() => setOpen((v) => !v)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-brand-black hover:bg-black/[0.03]" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="admin-mobile-nav">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <div className={"fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 md:hidden " + (open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")} onClick={() => setOpen(false)} aria-hidden="true" />

      <div className={"grid " + desktopWidth}>
        <aside
          id="admin-mobile-nav"
          className={"fixed inset-y-0 left-0 z-50 flex w-[292px] max-w-[86vw] flex-col border-r border-white/10 bg-[#0C0C0C] text-white transition-transform duration-300 ease-out md:static md:z-auto md:w-auto md:max-w-none md:translate-x-0 md:sticky md:top-0 md:h-screen " + (open ? "translate-x-0" : "-translate-x-full md:translate-x-0")}
        >
          <div className={"border-b border-white/10 " + (collapsed ? "px-3 py-5" : "px-5 py-5")}>
            <div className="flex items-start justify-between gap-3">
              <div className={"min-w-0 " + (collapsed ? "md:hidden" : "")}>
                <div className="font-display text-[1.7rem] leading-none tracking-[0.01em]">Bijou <span className="text-[#7ACD5D]">Admin</span></div>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Operations platform</p>
              </div>
              {collapsed ? <div className="mx-auto hidden h-10 w-10 items-center justify-center rounded-xl bg-white/5 font-display text-lg text-[#7ACD5D] md:flex">B</div> : null}
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white md:hidden" aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            {user && !collapsed && (
              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <p className="truncate text-[13px] font-medium text-white/90">{user.fullName}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9FD88A]/80">{user.role.replaceAll("_", " ")}</p>
              </div>
            )}
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-5">
              {groups.map((group) => (
                <div key={group.name}>
                  {!collapsed && <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/28">{group.name}</p>}
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href || pathname.startsWith(item.href + "/");
                      const showOrderBadge = item.href === "/admin/orders" && canSeeOrders && newOrderCount > 0;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={"group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition " + (active ? "bg-white/[0.1] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" : "text-white/62 hover:bg-white/[0.05] hover:text-white") + (collapsed ? " md:justify-center md:px-0" : "")}
                        >
                          <span className="relative inline-flex">
                            <Icon size={17} className={active ? "text-[#7ACD5D]" : "text-white/45 group-hover:text-white/75"} />
                            {showOrderBadge && collapsed && (
                              <span className={"absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-[#7ACD5D] ring-2 ring-[#0C0C0C] " + (orderPulse ? "animate-pulse" : "")} />
                            )}
                          </span>
                          <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
                          {showOrderBadge && !collapsed && (
                            <span className={"ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#7ACD5D] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#0A1408] " + (orderPulse ? "animate-pulse" : "")}>
                              {newOrderCount > 99 ? "99+" : newOrderCount}
                            </span>
                          )}
                          {showOrderBadge && collapsed && <span className="sr-only">{newOrderCount} new orders</span>}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </nav>

          <div className="border-t border-white/10 px-3 py-3 space-y-1">
            <a
              href={storefrontUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={"flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/72 hover:bg-white/[0.05] hover:text-white " + (collapsed ? "md:justify-center" : "")}
              title="Open storefront"
            >
              <ExternalLink size={17} className="text-[#9FD88A]/80" />
              <span className={collapsed ? "md:hidden" : ""}>View storefront</span>
            </a>
            <button onClick={toggleCollapsed} className="hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/55 hover:bg-white/[0.05] hover:text-white md:flex">
              {collapsed ? <ChevronRight size={17} className="mx-auto" /> : <><ChevronLeft size={17} /><span>Collapse sidebar</span></>}
            </button>
            <button onClick={logout} className={"flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/62 hover:bg-white/[0.05] hover:text-white " + (collapsed ? "md:justify-center" : "")}>
              <LogOut size={17} /> <span className={collapsed ? "md:hidden" : ""}>Sign out</span>
            </button>
          </div>
        </aside>
        <div className="min-w-0">
          <div className="hidden md:flex sticky top-0 z-30 items-center justify-between gap-4 border-b border-black/8 bg-[#F4F4EF]/92 px-6 py-3 backdrop-blur">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/35">Bijou Admin</p>
              <p className="mt-0.5 truncate text-sm text-brand-black/60">{user?.fullName ? `Signed in as ${user.fullName}` : "Operations dashboard"}</p>
            </div>
            <div className="flex items-center gap-3">
              {user && <StaffNotificationBell scope={user.role === "KITCHEN_STAFF" ? "kitchen" : "admin"} href="/admin/notifications" />}
            </div>
          </div>
          {children}
        </div>
      </div>

      {orderToast && canSeeOrders && (
        <div className="fixed bottom-5 right-5 z-[70] w-[min(92vw,340px)] rounded-2xl border border-black/10 bg-white p-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)]">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF7E8] text-[#4D8A39] ring-1 ring-[#7ACD5D]/20">
              <ShoppingBag size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-brand-black">New order received</p>
              <p className="mt-0.5 text-[12px] text-brand-black/55">{orderToast.reference}</p>
              <div className="mt-3 flex items-center gap-3">
                <Link
                  href={`/admin/orders?ref=${encodeURIComponent(orderToast.reference)}`}
                  onClick={() => setOrderToast(null)}
                  className="text-[12px] font-semibold text-[#4D8A39] hover:text-[#3E722D]"
                >
                  View order
                </Link>
                <button type="button" onClick={() => setOrderToast(null)} className="text-[12px] font-medium text-brand-black/40 hover:text-brand-black/70">Dismiss</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
