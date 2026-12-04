"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, User, UtensilsCrossed } from "lucide-react";
import { useCartCount } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";

export function MobileDock() {
  const pathname = usePathname();
  const count = useCartCount();
  const openCart = useUiStore((s) => s.openCart);

  if (pathname.startsWith("/checkout") || pathname.startsWith("/menu/")) return null;

  const items = [
    { href: "/", label: "Home", icon: Home, active: pathname === "/" },
    { href: "/menu", label: "Menu", icon: UtensilsCrossed, active: pathname.startsWith("/menu") },
    { href: "/cart", label: "Bag", icon: ShoppingBag, active: pathname === "/cart" },
    { href: "/account", label: "Account", icon: User, active: pathname === "/account" },
  ];

  return (
    <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 md:hidden">
      <nav
        aria-label="Quick navigation"
        className="pointer-events-auto mx-auto flex max-w-sm items-center justify-between gap-1 rounded-full border border-white/10 bg-brand-black/95 p-1.5 shadow-lift backdrop-blur-xl"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isBag = item.label === "Bag";
          return (
            <Link
              key={item.href}
              href={isBag ? "/cart" : item.href}
              onClick={
                isBag
                  ? (event) => {
                      event.preventDefault();
                      openCart();
                    }
                  : undefined
              }
              className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-2 text-[9px] font-semibold uppercase tracking-[0.08em] transition ${
                item.active ? "bg-white text-brand-black" : "text-white/65 hover:text-white"
              }`}
              aria-current={item.active ? "page" : undefined}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{item.label}</span>
              {isBag && count > 0 && (
                <span className="absolute right-1.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[8px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
