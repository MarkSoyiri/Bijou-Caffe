import { apiFetch } from "./api";
import type { Category, CustomizationGroup, MenuPayload, PaginatedProducts, Product } from "@bijou/shared";

const HIDDEN_SIZE_OPTION_LABELS = new Set(["regular", "large", "extra large", "xl", "small", "medium"]);

function shouldHideCustomizationGroup(group: CustomizationGroup): boolean {
  const id = group.id.trim().toLowerCase();
  const name = group.name.trim().toLowerCase();
  const isSizeLike =
    id === "portion" ||
    id === "size" ||
    id === "choose-size" ||
    name === "portion" ||
    name === "size" ||
    name === "choose size";
  if (!isSizeLike) return false;
  const labels = group.options.map((option) => option.label.trim().toLowerCase());
  return labels.length > 0 && labels.every((label) => HIDDEN_SIZE_OPTION_LABELS.has(label));
}

function normalizeProduct(product: Product): Product {
  if (!product?.customizationGroups?.length) return product;
  const customizationGroups = product.customizationGroups.filter((group) => !shouldHideCustomizationGroup(group));
  if (customizationGroups.length === product.customizationGroups.length) return product;
  return { ...product, customizationGroups };
}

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
  const data = await apiFetch<MenuPayload>("/menu");
  return { ...data, products: (data.products ?? []).map(normalizeProduct) };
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
  const data = await apiFetch<PaginatedProducts>(`/products${qs ? `?${qs}` : ""}`);
  return { ...data, items: (data.items ?? []).map(normalizeProduct) };
}

export async function fetchProduct(slug: string): Promise<{ product: Product }> {
  const data = await apiFetch<{ product: Product }>(`/products/${encodeURIComponent(slug)}`);
  return { ...data, product: normalizeProduct(data.product) };
}

export async function fetchPublicEvents(): Promise<{ events: PublicEvent[] }> {
  return apiFetch<{ events: PublicEvent[] }>("/events");
}
