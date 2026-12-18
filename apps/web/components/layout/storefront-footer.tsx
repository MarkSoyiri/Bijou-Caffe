import Image from "next/image";
import Link from "next/link";
import { Instagram, MapPin, Phone } from "lucide-react";

const links = [
  { href: "/menu", label: "Menu" },
  { href: "/contact", label: "Contact" },
  { href: "/account", label: "My Account" },
  { href: "/login", label: "Sign in" },
];

export function StorefrontFooter() {
  return (
    <footer id="contact" className="bg-brand-black text-white">
      <div className="container-bijou px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-10 border-b border-white/10 pb-8 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.7fr_0.9fr]">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/assets/bjlogowhite.png"
                alt="BIJOU"
                width={64}
                height={64}
                className="h-14 w-14 object-contain"
              />
              <div>
                <p className="text-base font-semibold tracking-[0.06em] text-white">BIJOU CAFFE</p>
                <p className="mt-1 text-sm text-white/50">Good food, made with care.</p>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://www.instagram.com/bijoucaffe?utm_source=ig_web_button_share_sheet&fqnt=ZDNlZDc0MzIxNw=="
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-accent"
                aria-label="Instagram"
              >
                <Instagram size={15} />
              </a>
              <a
                href="tel:0530542266"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-accent"
                aria-label="Call BIJOU"
              >
                <Phone size={15} />
              </a>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Quick links</p>
            <ul className="mt-4 space-y-2.5">
              {links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm text-white/70 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Visit</p>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              <p className="flex items-start gap-2">
                <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
                <span>13 Adomaa Cres, Kumasi</span>
              </p>
              <p className="flex items-start gap-2">
                <Phone size={15} className="mt-0.5 shrink-0 text-accent" />
                <a href="tel:0530542266" className="transition hover:text-white">0530542266</a>
              </p>
              <p className="pl-6 text-white/50">Mon - Fri, 8:00am - 10:00pm</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BIJOU Caffe. All rights reserved.</p>
          <p>Kumasi, Ghana</p>
        </div>
      </div>
    </footer>
  );
}
