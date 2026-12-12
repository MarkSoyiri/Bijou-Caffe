import Link from "next/link";
import { ArrowRight, ChefHat, Shield, Truck, UserCog } from "lucide-react";

const options = [
  { href: "/admin/login", label: "Admin", description: "Business settings, staff, and full operations.", icon: Shield },
  { href: "/manager/login", label: "Manager", description: "Orders, menu, reservations, and daily operations.", icon: UserCog },
  { href: "/kitchen/login", label: "Kitchen Staff", description: "Kitchen board and order preparation.", icon: ChefHat },
  { href: "/rider/login", label: "Rider", description: "Deliveries, assignments, and status updates.", icon: Truck },
];

export default function StaffLoginEntryPage() {
  return (
    <main className="min-h-screen bg-[#F6F6F3] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-black/40">Bijou Caffe</p>
          <h1 className="mt-3 font-display text-4xl tracking-tight text-brand-black sm:text-5xl">Staff sign-in</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-brand-black/60">
            Choose your workspace to continue. Use the account assigned to you by Bijou Caffe.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <Link key={opt.href} href={opt.href} className="group rounded-2xl border border-black/10 bg-white p-5 shadow-sm transition hover:border-[#7ACD5D]/30 hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0C0C0C] text-[#7ACD5D]">
                    <Icon size={20} />
                  </div>
                  <ArrowRight size={16} className="mt-1 text-brand-black/25 transition group-hover:translate-x-0.5 group-hover:text-[#5a9a42]" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-brand-black">{opt.label}</h2>
                <p className="mt-1 text-sm leading-6 text-brand-black/55">{opt.description}</p>
                <p className="mt-4 text-[12px] font-semibold text-accent">Continue to {opt.label} login</p>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-brand-black/50">
          Customer? <Link href="/login" className="font-semibold text-accent hover:text-accent-deep">Sign in here</Link>
        </p>
      </div>
    </main>
  );
}
