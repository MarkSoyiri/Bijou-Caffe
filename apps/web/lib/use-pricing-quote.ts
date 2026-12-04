"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PricingQuote } from "@bijou/shared";
import { apiFetch } from "./api";
import type { CartItem } from "@/stores/cart-store";

export function usePricingQuote(items: CartItem[]) {
  const payload = useMemo(
    () => ({
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        selectedOptionIds: item.selections.map((s) => s.optionId),
      })),
    }),
    [items],
  );

  const enabled = items.length > 0;
  const query = useQuery({
    queryKey: ["pricing-quote", payload],
    queryFn: () => apiFetch<PricingQuote>("/events/quote", { method: "POST", body: JSON.stringify(payload) }),
    enabled,
    staleTime: 15_000,
  });

  const byKey = useMemo(() => {
    const map = new Map<string, PricingQuote["items"][number]>();
    const quoteItems = query.data?.items ?? [];
    items.forEach((item, index) => {
      const q = quoteItems[index];
      if (q) map.set(item.key, q);
    });
    return map;
  }, [items, query.data?.items]);

  return { quote: query.data ?? null, byKey, isLoading: query.isLoading, error: query.error };
}
