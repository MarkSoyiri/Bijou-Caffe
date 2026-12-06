import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Instagram, MapPin, Phone } from "lucide-react";

const explore = [
  { href: "/menu", label: "Menu" },
  { href: "/signature", label: "Signature dishes" },
  { href: "/#experience", label: "The experience" },
  { href: "/contact", label: "Contact" },
];

const account = [
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Create account" },
  { href: "/account", label: "My account" },
  { href: "/checkout", label: "Checkout" },
];

export function StorefrontFooter() {
  return (
    <footer id="contact" className="bg-brand-black text-white">
      <div className="container-bijou py-14 sm:py-16 lg:py-20">
        <div className="grid gap-12 border-b border-white/10 pb-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="eyebrow text-white/50">
              
              BIJOU
            </p>
            <h2 className="mt-4 max-w-3xl font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88] tracking-[0.01em] text-white">
              Premium food.
              <br />
              <span className="font-accent italic tracking-[-0.02em] text-accent">Delivered with intention.</span>
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-7 text-white/60 sm:text-base">
              Tacos, fried rice, jollof, burgers, chicken, local meals, pastries, and drinks.
            </p>
          </div>
          <div className="flex flex-col gap-4 lg:items-end">
            <Link href="/menu" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white">
              Order now <ArrowUpRight size={16} />
            </Link>
            <p className="text-sm text-white/45">Delivery & pickup in Kumasi, Ghana</p>
          </div>
        </div>

        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image
              src="/assets/bjlogowhite.png"
              alt="BIJOU"
              width={96}
              height={96}
              className="h-24 w-24 object-contain"
            />
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/55">
              Kumasi, Ghana.
            </p>
            <div className="mt-5 flex gap-2">
              <a href="https://www.instagram.com/bijoucaffe?utm_source=ig_web_button_share_sheet&fqnt=ZDNlZDc0MzIxNw==" target="_blank" rel="noreferrer" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-accent" aria-label="Instagram">
                <Instagram size={16} />
              </a>
              <a href="tel:0530542266" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-accent" aria-label="Call BIJOU">
                <Phone size={16} />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-white">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">Account</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              {account.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-white">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">Visit</h3>
            <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-white/65">
              <MapPin size={15} className="mt-1 shrink-0 text-accent" />
              <span>
                13 Adomaa Cres, Kumasi<br />
                <span className="text-white/40">Ghana</span><br />
                <a href="https://maps.app.goo.gl/E2VeWS9o6UtzveKx6" target="_blank" rel="noreferrer" className="text-accent/90 transition hover:text-accent">Get directions</a>
              </span>
            </p>
            <p className="mt-4 text-sm leading-6 text-white/65">
              Opening hours<br />
              <span className="text-white/40">Mon - Fri, 08:00am - 10:00pm</span>
            </p>
            <p className="mt-4 text-sm leading-6 text-white/65">
              Call to order<br />
              <a href="tel:0530542266" className="text-white/40 transition hover:text-accent">0530542266</a>
              <span className="text-white/40"> / </span>
              <a href="tel:0500080382" className="text-white/40 transition hover:text-accent">0500080382</a>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-6 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>Â© {new Date().getFullYear()} BIJOU. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Privacy â€” coming soon</span>
            <span>Terms â€” coming soon</span>
            <Link href="/?home=1" className="text-white/60 transition hover:text-white">Back to top</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

