"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Bell, Menu, ShoppingBag, User, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCartCount } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { apiFetch } from "@/lib/api";

const links = [
  { href: "/?home=1", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/signature", label: "Signature" },
  { href: "/orders", label: "Orders" },
  { href: "/contact", label: "Contact" },
];

function isActive(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function StorefrontNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const count = useCartCount();
  const openCart = useUiStore((s) => s.openCart);
  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: { fullName: string } }>("/auth/me"),
    retry: false,
  });
  const { data: notifData } = useQuery({
    queryKey: ["notifications-unread-count"],
    queryFn: () => apiFetch<{ unreadCount: number }>("/notifications/unread-count"),
    enabled: Boolean(data?.user),
    retry: false,
    refetchInterval: 15000,
  });
  const prevUnreadRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const unread = notifData?.unreadCount;
    if (typeof unread !== "number") return;
    if (prevUnreadRef.current === null) {
      prevUnreadRef.current = unread;
      return;
    }
    if (unread > prevUnreadRef.current) {
      try {
        const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
        void ctx.close();
      } catch {
        /* ignore audio errors */
      }
    }
    prevUnreadRef.current = unread;
  }, [notifData?.unreadCount]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const firstName = data?.user?.fullName?.split(" ")[0];
  const unreadCount = notifData?.unreadCount ?? 0;
  const onDarkHero = pathname === "/" && !scrolled;

  const shell = onDarkHero
    ? "bg-transparent border-transparent"
    : "bg-white/80 backdrop-blur-xl border-brand-black/10 shadow-[0_1px_0_rgba(8,8,8,0.04)]";

  const linkBase =
    "relative px-1 py-2 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";
  const linkIdle = onDarkHero ? "text-white hover:text-white/80" : "text-brand-black hover:text-accent";
  const linkActive = onDarkHero ? "text-white" : "text-brand-black";

  const iconBtn = onDarkHero
    ? "border-white/30 text-white hover:bg-white hover:text-brand-black"
    : "border-brand-black/15 text-brand-black hover:border-brand-black/30 hover:bg-brand-offwhite";

  const cartBtn = onDarkHero
    ? "bg-white text-brand-black hover:bg-accent hover:text-white"
    : "bg-brand-black text-white hover:bg-brand-black/90";

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 border-b pt-[env(safe-area-inset-top,0px)] transition-all duration-300 ease-editorial ${shell}`}>
        <div className="container-bijou">
          <div className="flex h-[96px] items-center justify-between gap-6 sm:h-28">
            <Link href="/menu" className="group flex shrink-0 items-center select-none" aria-label="Go to menu">
              <Image
                src={onDarkHero ? "/assets/bjlogowhite.png" : "/assets/bjlogoblack.png"}
                alt="BIJOU"
                width={196}
                height={78}
                priority
                className="h-[78px] w-auto object-contain transition-transform duration-500 ease-editorial group-hover:scale-[1.03] sm:h-[90px]"
              />
            </Link>

            <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
              {links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`${linkBase} ${active ? linkActive : linkIdle}`}
                  >
                    {link.label}
                    <span
                      className={`absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-accent transition-opacity duration-200 ${
                        active ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              {data?.user && (
                <Link
                  href="/notifications"
                  className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full transition ${onDarkHero ? "text-white hover:bg-white/10" : "text-[#080808] hover:bg-black/[0.04]"}`}
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                >
                  <Bell size={16} strokeWidth={1.8} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
              )}
              <Link
                href={data?.user ? "/account" : "/login"}
                className={`hidden h-11 items-center gap-2 rounded-full border px-4 text-[12px] font-semibold transition lg:inline-flex ${iconBtn}`}
                aria-label={data?.user ? "Your account" : "Sign in"}
              >
                <User size={15} strokeWidth={1.8} />
                <span className="max-w-24 truncate">{data?.user ? firstName || "Account" : "Sign in"}</span>
              </Link>

              <button
                type="button"
                onClick={openCart}
                className={`relative inline-flex h-10 w-10 select-none items-center justify-center rounded-full transition active:scale-[0.98] [touch-action:manipulation] ${onDarkHero ? "text-white hover:bg-white/10" : "text-[#080808] hover:bg-black/[0.04]"}`}
                aria-label={`Open cart${count > 0 ? `, ${count} items` : ""}`}
              >
                <ShoppingBag size={20} strokeWidth={1.8} />
                {count > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#668B53] px-1 text-[9px] font-bold text-white">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`inline-flex h-11 w-11 select-none items-center justify-center rounded-full transition active:scale-[0.97] [touch-action:manipulation] md:hidden ${onDarkHero ? "text-white hover:bg-white/10" : "text-[#080808] hover:bg-black/[0.04]"}`}
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
              >
                <Menu size={18} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[75] flex flex-col bg-brand-black text-white md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="flex h-[96px] items-center justify-between px-5 pt-[env(safe-area-inset-top,0px)] box-content">
              <Link href="/menu" onClick={() => setOpen(false)} className="flex items-center" aria-label="Go to menu">
                <Image
                  src="/assets/bjlogowhite.png"
                  alt="BIJOU"
                  width={196}
                  height={78}
                  className="h-[78px] w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] pt-6">
              <nav className="flex flex-col" aria-label="Mobile primary">
                {links.map((link, index) => {
                  const active = isActive(pathname, link.href);
                  return (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06 + index * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="group flex items-center justify-between border-b border-white/10 py-5"
                      >
                        <span className="flex items-baseline gap-4">
                          <span className="text-[10px] font-semibold tracking-[0.2em] text-accent">0{index + 1}</span>
                          <span className={`font-display text-[3rem] leading-none tracking-[0.02em] ${active ? "text-white" : "text-white/85"}`}>{link.label}</span>
                        </span>
                        <ArrowUpRight size={20} className="text-white/45 transition group-hover:text-accent" />
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32, duration: 0.5 }}
                className="mt-8"
              >
                <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">Order from BIJOU</p>
                  <p className="mt-3 font-display text-3xl tracking-[0.02em] text-white">Kumasi, Ghana</p>
                  <p className="mt-1 text-sm text-white/60">Delivery & pickup available</p>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Link
                      href={data?.user ? "/account" : "/login"}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white"
                    >
                      <User size={15} /> {data?.user ? "Account" : "Sign in"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        openCart();
                      }}
                      className="flex items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-brand-black"
                    >
                      <ShoppingBag size={15} /> Bag ({count})
                    </button>
                  </div>
                  {data?.user && (
                    <Link
                      href="/notifications"
                      onClick={() => setOpen(false)}
                      className="mt-2 flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white"
                    >
                      <Bell size={15} /> Notifications {unreadCount > 0 ? `(${unreadCount > 99 ? "99+" : unreadCount})` : ""}
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

