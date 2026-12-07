import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore, cartItemLineTotal, cartItemUnitTotal } from "./cart-store";

const baseItem = {
  productId: "p1",
  slug: "iced-coffee",
  name: "Iced Coffee",
  image: null,
  unitPricePesewas: 3500,
  quantity: 1,
  selections: [],
  specialInstructions: "",
};

describe("cart store", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
    (globalThis as any).localStorage.clear();
  });

  it("adds items and updates quantity", () => {
    useCartStore.getState().addItem(baseItem);
    expect(useCartStore.getState().items).toHaveLength(1);
    useCartStore.getState().updateQuantity(useCartStore.getState().items[0].key, 3);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it("calculates line totals with customization deltas", () => {
    const item = {
      ...baseItem,
      selections: [{ groupId: "g1", groupName: "Size", optionId: "l", optionLabel: "Large", priceDeltaPesewas: 500 }],
    };
    expect(cartItemUnitTotal(item)).toBe(4000);
    expect(cartItemLineTotal({ ...item, key: "k" })).toBe(4000);
  });

  it("removes items and clears cart", () => {
    useCartStore.getState().addItem(baseItem);
    const key = useCartStore.getState().items[0].key;
    useCartStore.getState().removeItem(key);
    expect(useCartStore.getState().items).toHaveLength(0);
    useCartStore.getState().addItem(baseItem);
    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("treats different customizations as different cart lines", () => {
    useCartStore.getState().addItem(baseItem);
    useCartStore.getState().addItem({
      ...baseItem,
      selections: [{ groupId: "g1", groupName: "Size", optionId: "l", optionLabel: "Large", priceDeltaPesewas: 500 }],
    });
    expect(useCartStore.getState().items).toHaveLength(2);
  });

  it("persists cart to localStorage", () => {
    useCartStore.getState().addItem(baseItem);
    const raw = (globalThis as any).localStorage.getItem("bijou-cart");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw);
    expect(parsed.state.items).toHaveLength(1);
  });

  it("merges lines that become identical after an edit", () => {
    useCartStore.getState().addItem(baseItem);
    useCartStore.getState().addItem({
      ...baseItem,
      selections: [{ groupId: "g1", groupName: "Size", optionId: "l", optionLabel: "Large", priceDeltaPesewas: 500 }],
    });
    const [plain, customized] = useCartStore.getState().items;
    useCartStore.getState().updateQuantity(plain.key, 2);
    // Removing the customization makes the second line identical to the first.
    useCartStore.getState().updateItem(customized.key, { selections: [] });
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
  });
});
