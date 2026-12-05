import type { Product } from "@bijou/shared";

/**
 * Central image map. Uses Cloudinary-hosted Bijou media assets.
 */
const CLOUDINARY_MEDIA: Record<string, string> = {
    "Hot, fresh, and made to keep you coming back for more ðŸ˜ŠðŸ“ž 0530542266-0500080382 to place your o.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437980/bijou-caffe/site-media/hot-fresh-and-made-to-keep-you-coming-back-for-more-0530542266-0500080382-to-pla.jpg",
    "ð“¦ð“ªð“»ð“·ð“²ð“·ð“°â€¼ï¸ð“£ð“±ð“²ð“¼ ð“•ð“»ð“®ð“·ð“¬ð“± ð“£ð“ªð“¬ð“¸ð“¼ ð“²ð“¼ ð“²ð“»ð“»ð“®ð“¼ð“²ð“¼ð“½ð“²ð“«ð“µð“® ðŸ¥µ (4).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796438000/bijou-caffe/site-media/4.jpg",
    "redbull.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437985/bijou-caffe/site-media/redbull.jpg",
    "hunters.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437981/bijou-caffe/site-media/hunters.jpg",
    "gamenight.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437978/bijou-caffe/site-media/gamenight.jpg",
    "Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437968/bijou-caffe/site-media/discover-the-best-of-bijou-with-our-top-3-signature-meals-diamonds-on-your-plate.jpg",
    "game-night.mp4":  "https://res.cloudinary.com/cubiglnr/video/upload/v1796437976/bijou-caffe/site-media/game-night.mp4",
    "ð“¦ð“ªð“»ð“·ð“²ð“·ð“°â€¼ï¸ð“£ð“±ð“²ð“¼ ð“•ð“»ð“®ð“·ð“¬ð“± ð“£ð“ªð“¬ð“¸ð“¼ ð“²ð“¼ ð“²ð“»ð“»ð“®ð“¼ð“²ð“¼ð“½ð“²ð“«ð“µð“® ðŸ¥µ (2).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437999/bijou-caffe/site-media/2.jpg",
    "french_taco_meals.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437972/bijou-caffe/site-media/french-taco-meals.jpg",
    "Beef or chicken Or are you feeling like Sarkodie todayðŸ˜‰ðŸ˜‰#bijoujollof #food.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437960/bijou-caffe/site-media/beef-or-chicken-or-are-you-feeling-like-sarkodie-today-bijoujollof-food.jpg",
    "heiniken.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437979/bijou-caffe/site-media/heiniken.jpg",
    "Fried rice hits different at Bijou. Dine in. Pick up. Or get it delivered.#bijou #kumasi.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437973/bijou-caffe/site-media/fried-rice-hits-different-at-bijou-dine-in-pick-up-or-get-it-delivered-bijou-kum.jpg",
    "ð“¦ð“ªð“»ð“·ð“²ð“·ð“°â€¼ï¸ð“£ð“±ð“²ð“¼ ð“•ð“»ð“®ð“·ð“¬ð“± ð“£ð“ªð“¬ð“¸ð“¼ ð“²ð“¼ ð“²ð“»ð“»ð“®ð“¼ð“²ð“¼ð“½ð“²ð“«ð“µð“® ðŸ¥µ (1).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437998/bijou-caffe/site-media/1.jpg",
    "Wrapped in flavor, filled with French flair.Bijou French tacos.  Order now (1).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437997/bijou-caffe/site-media/wrapped-in-flavor-filled-with-french-flair-bijou-french-tacos-order-now-1.jpg",
    "Flavors as bold as your style.Order now.#Bijou #frenchtacos.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437970/bijou-caffe/site-media/flavors-as-bold-as-your-style-order-now-bijou-frenchtacos.jpg",
    "Wrapped in flavor, filled with French flair.Bijou French tacos.  Order now.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437997/bijou-caffe/site-media/wrapped-in-flavor-filled-with-french-flair-bijou-french-tacos-order-now.jpg",
    "spicy_yam_chops.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437994/bijou-caffe/site-media/spicy-yam-chops.jpg",
    "Release stress and get satisfied ðŸ™‰Only at bijou â¤ï¸ (2).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437986/bijou-caffe/site-media/release-stress-and-get-satisfied-only-at-bijou-2.jpg",
    "coke bottle.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437965/bijou-caffe/site-media/coke-bottle.jpg",
    "signature-hero.mp4":  "https://res.cloudinary.com/cubiglnr/video/upload/v1796437991/bijou-caffe/site-media/signature-hero.mp4",
    "Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437969/bijou-caffe/site-media/discover-the-best-of-bijou-with-our-top-3-signature-meals-diamonds-on-your-plate.jpg",
    "Release stress and get satisfied ðŸ™‰Only at bijou â¤ï¸ (1).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437986/bijou-caffe/site-media/release-stress-and-get-satisfied-only-at-bijou-1.jpg",
    "next_meal.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437983/bijou-caffe/site-media/next-meal.jpg",
    "Founders day ðŸ‡¬ðŸ‡­#bijou #foundersday.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437971/bijou-caffe/site-media/founders-day-bijou-foundersday.jpg",
    "Hot, fresh, and made to keep you coming back for more ðŸ˜ŠðŸ“ž 0530542266-0500080382 to place your o (1).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437979/bijou-caffe/site-media/hot-fresh-and-made-to-keep-you-coming-back-for-more-0530542266-0500080382-to-pla.jpg",
    "Come letâ€™s have fun this fridayyyyy#gamenight.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437966/bijou-caffe/site-media/come-let-s-have-fun-this-fridayyyyy-gamenight.jpg",
    "bjlogowhite.png":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437964/bijou-caffe/site-media/bjlogowhite.png",
    "Release stress and get satisfied ðŸ™‰Only at bijou â¤ï¸ (3).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437987/bijou-caffe/site-media/release-stress-and-get-satisfied-only-at-bijou-3.jpg",
    "tacotuesday_promo.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437996/bijou-caffe/site-media/tacotuesday-promo.jpg",
    "Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (1).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437967/bijou-caffe/site-media/discover-the-best-of-bijou-with-our-top-3-signature-meals-diamonds-on-your-plate.jpg",
    "can coke.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437964/bijou-caffe/site-media/can-coke.jpg",
    "Release stress and get satisfied ðŸ™‰Only at bijou â¤ï¸.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437988/bijou-caffe/site-media/release-stress-and-get-satisfied-only-at-bijou.jpg",
    "ð“¦ð“ªð“»ð“·ð“²ð“·ð“°â€¼ï¸ð“£ð“±ð“²ð“¼ ð“•ð“»ð“®ð“·ð“¬ð“± ð“£ð“ªð“¬ð“¸ð“¼ ð“²ð“¼ ð“²ð“»ð“»ð“®ð“¼ð“²ð“¼ð“½ð“²ð“«ð“µð“® ðŸ¥µ (3).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796438000/bijou-caffe/site-media/3.jpg",
    "savanna.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437988/bijou-caffe/site-media/savanna.jpg",
    "sweet_potato_chips_n_wings.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437995/bijou-caffe/site-media/sweet-potato-chips-n-wings.jpg",
    "ð“¦ð“ªð“»ð“·ð“²ð“·ð“°â€¼ï¸ð“£ð“±ð“²ð“¼ ð“•ð“»ð“®ð“·ð“¬ð“± ð“£ð“ªð“¬ð“¸ð“¼ ð“²ð“¼ ð“²ð“»ð“»ð“®ð“¼ð“²ð“¼ð“½ð“²ð“«ð“µð“® ðŸ¥µ (5).jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796438001/bijou-caffe/site-media/5.jpg",
    "signature_poster.jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437994/bijou-caffe/site-media/signature-poster.jpg",
    "bijou-hero.mp4":  "https://res.cloudinary.com/cubiglnr/video/upload/v1796437963/bijou-caffe/site-media/bijou-hero.mp4",
    "Loaded and delicious. Only at Bijou.Order now..jpg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437982/bijou-caffe/site-media/loaded-and-delicious-only-at-bijou-order-now.jpg",
    "loaded_fries.jpeg":  "https://res.cloudinary.com/cubiglnr/image/upload/v1796437983/bijou-caffe/site-media/loaded-fries.jpg"
};
const m = (file: string) => CLOUDINARY_MEDIA[file] ?? /media/ + encodeURIComponent(file);

export const images = {
  hero: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  burger: m("Hot, fresh, and made to keep you coming back for more 😊📞 0530542266-0500080382 to place your o.jpg"),
  burgerClose: m("Hot, fresh, and made to keep you coming back for more 😊📞 0530542266-0500080382 to place your o (1).jpg"),
  tacos: m("tacotuesday_promo.jpg"),
  friedRice: m("Fried rice hits different at Bijou. Dine in. Pick up. Or get it delivered.#bijou #kumasi.jpg"),
  jollof: m("Beef or chicken Or are you feeling like Sarkodie today😉😉#bijoujollof #food.jpg"),
  chicken: m("Release stress and get satisfied 🙉Only at bijou ❤️.jpg"),
  localMeal: m("Beef or chicken Or are you feeling like Sarkodie today😉😉#bijoujollof #food.jpg"),
  pastry: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  croissant: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  dessert: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (1).jpg"),
  drink: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  coffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  platter: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  kitchen: m("Release stress and get satisfied 🙉Only at bijou ❤️ (1).jpg"),
  restaurant: m("Release stress and get satisfied 🙉Only at bijou ❤️ (2).jpg"),
  // Legacy keys kept for compatibility.
  heroCoffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  latte: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  pour: m("Release stress and get satisfied 🙉Only at bijou ❤️ (3).jpg"),
  plate: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266.jpg"),
  brunch: m("Fried rice hits different at Bijou. Dine in. Pick up. Or get it delivered.#bijou #kumasi.jpg"),
  pizza: m("Loaded and delicious. Only at Bijou.Order now..jpg"),
  icedCoffee: m("Discover the best of Bijou with our top 3 signature meals!Diamonds on your plate.Call 0530542266 (2).jpg"),
  beans: m("Release stress and get satisfied 🙉Only at bijou ❤️ (3).jpg"),
  interior: m("Release stress and get satisfied 🙉Only at bijou ❤️ (2).jpg"),
  table: m("Release stress and get satisfied 🙉Only at bijou ❤️ (1).jpg"),
  barista: m("Release stress and get satisfied 🙉Only at bijou ❤️ (3).jpg"),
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
