import { apiFetch } from "./api";
import type { Category, MenuPayload, PaginatedProducts, Product } from "@bijou/shared";

export interface PublicEvent {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  image: string | null;
  enabled: boolean;
  showOnHomepage: boolean;
  recurringDay: number | null;
  startTime: string | null;
  endTime: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  featuredGames: string[];
  reservationEnabled: boolean;
  promotion: {
    enabled: boolean;
    discountType: "PERCENT" | "FIXED_PESAWAS";
    discountValue: number;
    appliesTo: "CATEGORY" | "PRODUCT" | "ALL";
    categorySlugs: string[];
    productIds: string[];
  } | null;
  displayOrder: number;
  isActiveToday: boolean;
}

export async function fetchMenu(): Promise<MenuPayload> {
  return apiFetch<MenuPayload>("/menu");
}

export async function fetchCategories(): Promise<{ categories: Category[] }> {
  return apiFetch<{ categories: Category[] }>("/menu/categories");
}

export async function fetchProducts(params: Record<string, string | number | boolean | undefined> = {}): Promise<PaginatedProducts> {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    sp.set(k, String(v));
  }
  const qs = sp.toString();
  return apiFetch<PaginatedProducts>(`/products${qs ? `?${qs}` : ""}`);
}

export async function fetchProduct(slug: string): Promise<{ product: Product }> {
  return apiFetch<{ product: Product }>(`/products/${encodeURIComponent(slug)}`);
}

export async function fetchPublicEvents(): Promise<{ events: PublicEvent[] }> {
  return apiFetch<{ events: PublicEvent[] }>("/events");
}
