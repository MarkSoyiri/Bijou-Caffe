"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartCustomizationSelection {
  groupId: string;
  groupName: string;
  optionId: string;
  optionLabel: string;
  priceDeltaPesewas: number;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  unitPricePesewas: number;
  quantity: number;
  selections: CartCustomizationSelection[];
  specialInstructions: string;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "key">) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateItem: (key: string, patch: Partial<Omit<CartItem, "key" | "productId" | "slug">>) => void;
  clear: () => void;
}

function normalizeSelections(selections: CartCustomizationSelection[]) {
  return [...selections].sort((a, b) => `${a.groupId}:${a.optionId}`.localeCompare(`${b.groupId}:${b.optionId}`));
}

export function cartItemKey(productId: string, selections: CartCustomizationSelection[], specialInstructions: string) {
  const sel = normalizeSelections(selections).map((s) => `${s.groupId}=${s.optionId}`).join("|");
  return `${productId}::${sel}::${specialInstructions.trim().toLowerCase()}`;
}

export function cartItemUnitTotal(item: Pick<CartItem, "unitPricePesewas" | "selections">) {
  const delta = item.selections.reduce((sum, s) => sum + s.priceDeltaPesewas, 0);
  return item.unitPricePesewas + delta;
}

export function cartItemLineTotal(item: CartItem) {
  return cartItemUnitTotal(item) * item.quantity;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => {
        const key = cartItemKey(item.productId, item.selections, item.specialInstructions);
        const existing = get().items.find((i) => i.key === key);
        if (existing) {
          set({ items: get().items.map((i) => i.key === key ? { ...i, quantity: i.quantity + item.quantity } : i) });
          return;
        }
        set({ items: [...get().items, { ...item, key }] });
      },
      removeItem: (key) => set({ items: get().items.filter((i) => i.key !== key) }),
      updateQuantity: (key, quantity) => {
        if (quantity <= 0) return set({ items: get().items.filter((i) => i.key !== key) });
        set({ items: get().items.map((i) => (i.key === key ? { ...i, quantity } : i)) });
      },
      updateItem: (key, patch) => {
        set((state) => {
          const current = state.items.find((i) => i.key === key);
          if (!current) return { items: state.items };
          const next = { ...current, ...patch };
          const nextKey = cartItemKey(next.productId, next.selections, next.specialInstructions);
          // If the edit makes this line identical to another cart line, merge
          // quantities instead of leaving two items with the same key.
          const duplicate = nextKey !== key ? state.items.find((i) => i.key === nextKey) : undefined;
          if (duplicate) {
            return {
              items: state.items
                .filter((i) => i.key !== key)
                .map((i) => (i.key === nextKey ? { ...i, quantity: i.quantity + next.quantity } : i)),
            };
          }
          return {
            items: state.items.map((i) => (i.key === key ? { ...next, key: nextKey } : i)),
          };
        });
      },
      clear: () => set({ items: [] }),
    }),
    {
      name: "bijou-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }),
    },
  ),
);

export function useCartCount() {
  return useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
}

export function useCartSubtotal() {
  return useCartStore((s) => s.items.reduce((sum, i) => sum + cartItemLineTotal(i), 0));
}
