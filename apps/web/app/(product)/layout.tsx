import { CartDrawer } from "@/components/storefront/cart-drawer";

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-brand-black">
      <CartDrawer />
      <main>{children}</main>
    </div>
  );
}
