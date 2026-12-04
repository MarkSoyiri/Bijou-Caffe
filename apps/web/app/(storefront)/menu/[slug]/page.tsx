import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/storefront/product-detail-client";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const name = slug.split("-").map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" ");
  return {
    title: `${name} | BIJOU`,
    description: `View ${name} at BIJOU.`,
    alternates: { canonical: `/menu/${slug}` },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}
