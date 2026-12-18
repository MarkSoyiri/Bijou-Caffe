"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ShoppingBag, User, UtensilsCrossed } from "lucide-react";
import { useCartCount } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";

export function MobileDock() {
  const pathname = usePathname();
  const count = useCartCount();
  const openCart = useUiStore((s) => s.openCart);

  if (pathname.startsWith("/checkout") || pathname.startsWith("/menu/") || pathname === "/cart") return null;

  const items = [
    { href: "/menu", label: "Menu", icon: UtensilsCrossed, active: pathname.startsWith("/menu") },
    { href: "/cart", label: "Bag", icon: ShoppingBag, active: pathname === "/cart" },
    { href: "/orders", label: "Orders", icon: ClipboardList, active: pathname.startsWith("/orders") },
    { href: "/account", label: "Account", icon: User, active: pathname === "/account" || pathname.startsWith("/account/") },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] md:hidden">
      <nav
        aria-label="Quick navigation"
        className="pointer-events-auto mx-auto flex max-w-sm items-center justify-between gap-1 rounded-full border border-white/10 bg-brand-black/95 p-1.5 shadow-lift backdrop-blur-xl"
      >
        {items.map(({ href, label, icon: Icon, active }) => {
          const isBag = href === "/cart";
          const content = (
            <>
              <span className="relative">
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {isBag && count > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </span>
              <span className={`text-[10px] tracking-[0.02em] ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
            </>
          );
          const className = `flex min-w-0 flex-1 select-none flex-col items-center gap-1 rounded-full px-3 py-2 transition duration-200 active:scale-[0.97] [touch-action:manipulation] ${
            active ? "bg-white/15 text-white" : "text-white/65 hover:text-white"
          }`;
          return isBag ? (
            <button key={href} type="button" onClick={openCart} className={className} aria-label={`Bag${count > 0 ? `, ${count} items` : ""}`}>
              {content}
            </button>
          ) : (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={className}>
              {content}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
