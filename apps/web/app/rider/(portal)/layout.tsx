import Link from "next/link";
import { AuthGuard } from "@/components/auth/auth-guard";

const nav = [
  { href: "/rider/dashboard", label: "Dashboard" },
  { href: "/rider/deliveries", label: "Deliveries" },
  { href: "/rider/history", label: "History" },
  { href: "/rider/profile", label: "Profile" },
];

export default function RiderPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={["RIDER"]} redirectTo="/rider/login">
      <header className="sticky top-0 z-10 border-b border-bijou-cream/70 bg-bijou-black text-bijou-white">
        <div className="px-4 py-4">
          <div className="font-display text-2xl">Bijou <span className="text-bijou-green">Rider</span></div>
          <p className="text-xs text-bijou-cream/70">Delivery Portal</p>
        </div>
        <nav className="grid grid-cols-4 gap-1 px-2 pb-2 text-xs">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-md px-2 py-2 text-center hover:bg-white/10">
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="px-4 py-4 pb-24">{children}</main>
    </AuthGuard>
  );
}
