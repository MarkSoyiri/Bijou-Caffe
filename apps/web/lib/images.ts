import type { Product } from "@bijou/shared";

/**
 * Central image map. Uses local Bijou media assets from /public/media.
 */
const m = (file: string) => `/media/${encodeURIComponent(file)}`;

export const images = {
  hero: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  burger: m("Hot, fresh, and made to keep you coming back for more ???? 0530542266-0500080382 to place your o.jpg"),
  burgerClose: m("Hot, fresh, and made to keep you coming back for more ???? 0530542266-0500080382 to place your o (1).jpg"),
  tacos: m("tacotuesday_promo.jpg"),
  friedRice: m("Fried rice hits different at Bijou. Dine in. Pick up. Or get it delivered.#bijou #kumasi.jpg"),
  jollof: m("Beef or chicken Or are you feeling like Sarkodie today????#bijoujollof #food.jpg"),
  chicken: m("Release stress and get satisfied ??Only at bijou ??.jpg"),
  localMeal: m("Beef or chicken Or are you feeling like Sarkodie today????#bijoujollof #food.jpg"),
  pastry: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  croissant: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  dessert: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (1).jpg"),
  drink: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  coffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  platter: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  kitchen: m("Release stress and get satisfied ??Only at bijou ?? (1).jpg"),
  restaurant: m("Release stress and get satisfied ??Only at bijou ?? (2).jpg"),
  // Legacy keys kept for compatibility.
  heroCoffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  latte: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  pour: m("Release stress and get satisfied ??Only at bijou ?? (3).jpg"),
  plate: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  brunch: m("Fried rice hits different at Bijou. Dine in. Pick up. Or get it delivered.#bijou #kumasi.jpg"),
  pizza: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  icedCoffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  beans: m("Release stress and get satisfied ??Only at bijou ?? (3).jpg"),
  interior: m("Release stress and get satisfied ??Only at bijou ?? (2).jpg"),
  table: m("Release stress and get satisfied ??Only at bijou ?? (1).jpg"),
  barista: m("Release stress and get satisfied ??Only at bijou ?? (3).jpg"),
} as const;

export const categoryImages: Record<string, string> = {
  tacos: images.tacos,
  "fried-rice": images.friedRice,
  "bijou-fried-rice": images.friedRice,
  jollof: images.jollof,
  "bijou-jollof": images.jollof,
  burgers: images.burger,
  "signature-burgers": images.burger,
  chicken: images.chicken,
  "chicken-specials": images.chicken,
  "chicken-dishes": images.chicken,
  "local-meals": images.localMeal,
  "local-ghanaian-meals": images.localMeal,
  pastries: images.pastry,
  snacks: images.croissant,
  desserts: images.dessert,
  drinks: images.drink,
  beverages: images.drink,
  coffee: images.coffee,
  "main-plates": images.localMeal,
  "quick-plates": images.tacos,
};

export function productImage(product: Pick<Product, "images" | "category" | "name">): string {
  if (product.images?.[0]) return product.images[0];
  const slug = product.category?.slug ?? "";
  if (categoryImages[slug]) return categoryImages[slug];
  const name = product.name.toLowerCase();
  if (name.includes("taco")) return images.tacos;
  if (name.includes("jollof")) return images.jollof;
  if (name.includes("fried rice")) return images.friedRice;
  if (name.includes("burger")) return images.burger;
  if (name.includes("chicken")) return images.chicken;
  if (name.includes("drink") || name.includes("juice") || name.includes("coffee")) return images.drink;
  if (name.includes("pastry") || name.includes("croissant")) return images.pastry;
  return images.platter;
}

export function categoryImage(slug: string, provided?: string | null): string {
  if (provided) return provided;
  return categoryImages[slug] ?? images.platter;
}
