"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, ShoppingBag, ChefHat, UtensilsCrossed, Tags, Sparkles, CalendarDays,
  BookUser, CreditCard, Bike, Truck, Users, Settings, LogOut, Menu, X, ScrollText, BadgePercent, BarChart3, Radio, Mail, Bell
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";

type AuthUser = { id: string; fullName: string; email: string; role: string };

const NAV = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/kitchen", label: "Kitchen", icon: ChefHat, roles: ["ADMIN", "MANAGER", "KITCHEN_STAFF"] },
  { href: "/admin/products", label: "Menu Management", icon: UtensilsCrossed, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/categories", label: "Categories", icon: Tags, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/signature", label: "Signature & Experiences", icon: Sparkles, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/promotions", label: "Promotions", icon: BadgePercent, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/events", label: "Events", icon: CalendarDays, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/reservations", label: "Reservations", icon: BookUser, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/customers", label: "Customers", icon: Users, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/contact-messages", label: "Contact Messages", icon: Mail, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/finance", label: "Finance & Analytics", icon: BarChart3, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, roles: ["ADMIN"] },
  { href: "/admin/riders", label: "Riders", icon: Bike, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/dispatch", label: "Dispatch", icon: Radio, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/deliveries", label: "Deliveries", icon: Truck, roles: ["ADMIN", "MANAGER"] },
  { href: "/admin/staff", label: "Staff & Permissions", icon: Users, roles: ["ADMIN"] },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText, roles: ["ADMIN"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["ADMIN", "MANAGER"] },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);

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

  async function logout() {
    try { await apiFetch("/auth/logout", { method: "POST" }); } catch {}
    router.push("/admin/login");
  }

  const items = NAV.filter((n) => !user || n.roles.includes(user.role));

  return (
    <div className="admin-theme min-h-screen bg-[#F4F5F2] text-brand-black">
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-black/15 bg-white px-4 py-3">
        <div className="font-display text-xl">Bijou <span className="text-accent">Admin</span></div>
        <button onClick={() => setOpen(v => !v)} className="rounded-md p-2 hover:bg-black/5" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="admin-mobile-nav">
          {open ? <X size={20}/> : <Menu size={20}/>}
        </button>
      </div>

      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 md:hidden ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div className="grid md:grid-cols-[260px_1fr]">
        <aside
          id="admin-mobile-nav"
          className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-white/10 bg-[#111111] text-white transition-transform duration-300 ease-out md:static md:z-auto md:w-auto md:max-w-none md:translate-x-0 md:border-b-0 md:border-r md:border-black/10 md:sticky md:top-0 md:h-screen ${
            open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/10 px-6 py-6">
            <div>
              <div className="font-display text-2xl tracking-wide">Bijou <span className="text-accent">Admin</span></div>
              <p className="mt-1 text-xs text-white/65">Operations Portal</p>
              {user && <p className="mt-3 text-xs text-white/80">{user.fullName} · {user.role.replace("_", " ")}</p>}
            </div>
            <button onClick={() => setOpen(false)} className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-white md:hidden" aria-label="Close menu">
              <X size={18} />
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 md:max-h-[calc(100vh-180px)]">
            {items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-white/12 text-white" : "text-white/72 hover:bg-white/8 hover:text-white"}`}>
                  <Icon size={16} className={active ? "text-accent" : ""} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="px-3 pb-4 mt-auto">
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/72 hover:bg-white/8 hover:text-white">
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}