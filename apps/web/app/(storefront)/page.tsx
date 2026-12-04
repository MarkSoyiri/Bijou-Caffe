import type { Metadata } from "next";
import { HomePage } from "@/components/storefront/home-page";

export const metadata: Metadata = {
  title: "BIJOU | Premium Food, Delivered",
  description: "BIJOU is a premium food brand in Kumasi, Ghana. Order tacos, fried rice, jollof, burgers, chicken, local meals, pastries, and drinks for delivery or pickup.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "BIJOU | Premium Food, Delivered",
    description: "Premium food in Kumasi, Ghana. Order your favourites for delivery or pickup.",
    type: "website",
  },
};

export default function Page() {
  return <HomePage />;
}
