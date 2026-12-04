import { Asterisk } from "lucide-react";

const items = [
  "Main Plates",
  "Bijou Fried Rice",
  "Bijou Jollof",
  "Sweet Potato Chips & Wings",
  "Quick Plates",
  "French Taco Meal",
  "Loaded Fries",
  "Drinks",
];

export function Marquee() {
  const row = [...items, ...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-brand-black py-4 text-white sm:py-5">
      <div className="mask-fade-x flex w-max animate-marquee items-center gap-8 whitespace-nowrap sm:gap-12">
        {row.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="flex items-center gap-8 text-[11px] font-semibold uppercase tracking-[0.26em] text-white/85 sm:gap-12 sm:text-xs"
            aria-hidden={index >= items.length}
          >
            {item}
            <Asterisk size={15} className="text-accent" strokeWidth={1.6} />
          </span>
        ))}
      </div>
    </div>
  );
}
