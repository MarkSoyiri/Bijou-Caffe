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
      <main className="pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] pt-[calc(4.5rem+env(safe-area-inset-top,0px))] sm:pt-[calc(5rem+env(safe-area-inset-top,0px))] md:pb-0">{children}</main>
      <div className="pwa-hidden pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] md:pb-0">
        <StorefrontFooter />
      </div>
      <MobileDock />
    </div>
  );
}
