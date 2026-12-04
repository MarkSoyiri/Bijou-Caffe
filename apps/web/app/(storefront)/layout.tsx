import { StorefrontNav } from "@/components/layout/storefront-nav";
import { StorefrontFooter } from "@/components/layout/storefront-footer";
import { MobileDock } from "@/components/layout/mobile-dock";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { PromoPopup } from "@/components/storefront/promo-popup";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-brand-black">
      <StorefrontNav />
      <CartDrawer />
      <PromoPopup />
      <main className="pb-24 pt-[72px] sm:pt-20 md:pb-0">{children}</main>
      <StorefrontFooter />
      <MobileDock />
    </div>
  );
}
