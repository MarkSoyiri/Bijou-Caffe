"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useInView,
  type TargetAndTransition,
} from "framer-motion";

export type FanGalleryItem = {
  src: string;
  alt: string;
  title?: string;
};

export interface FanGalleryProps {
  items: FanGalleryItem[];
  cardWidth?: number;
  aspectRatio?: number; // width / height
  spacing?: number;
  curve?: number;
  tilt?: number;
  lift?: number;
  spread?: number;
  stackFrom?: "left" | "right" | "center";
  speed?: number;
  stagger?: number;
  bounce?: number;
  hoverSpeed?: number;
  radius?: number;
  entrance?: "stack" | "fan";
  trigger?: "scroll" | "mount";
  viewportStart?: number; // percentage from top where in-view triggers
  once?: boolean;
  showTitle?: boolean;
  activeIndex?: number;
  onSelect?: (index: number) => void;
  className?: string;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function FanGallery({
  items,
  cardWidth = 162,
  aspectRatio = 0.8,
  spacing = 0.69,
  curve = 0.14,
  tilt = 14.5,
  lift = 42,
  spread = 0.2,
  stackFrom = "left",
  speed = 0.7,
  stagger = 0.09,
  bounce = 0.35,
  hoverSpeed = 0.28,
  radius = 18,
  entrance = "stack",
  trigger = "scroll",
  viewportStart = 75,
  once = true,
  showTitle = false,
  activeIndex,
  onSelect,
  className = "",
}: FanGalleryProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, {
    once,
    margin: `0px 0px -${Math.max(0, 100 - viewportStart)}% 0px` as unknown as NonNullable<Parameters<typeof useInView>[1]>["margin"],
  });
  const [hovered, setHovered] = useState<number | null>(null);
  const [scale, setScale] = useState(1);

  const shouldShow = trigger === "mount" ? true : inView;
  const cardHeight = cardWidth / aspectRatio;
  const count = items.length;
  const mid = (count - 1) / 2;

  const layout = useMemo(() => {
    const step = cardWidth * spacing;
    const totalWidth = step * (count - 1) + cardWidth;
    return items.map((_, i) => {
      // position index relative to center
      const t = count <= 1 ? 0 : i - mid; // -mid..mid
      const absT = Math.abs(t);
      const norm = mid === 0 ? 0 : t / mid; // -1..1

      let x = t * step;
      if (stackFrom === "left") {
        x = i * step - (totalWidth - cardWidth) / 2;
      } else if (stackFrom === "right") {
        x = (count - 1 - i) * -step + (totalWidth - cardWidth) / 2;
      }

      const rotate = norm * tilt;
      const yCurve = absT * absT * curve * cardWidth;
      const baseY = yCurve;
      const z = Math.round(100 - absT * 10);
      return { x, baseY, rotate, z, norm };
    });
  }, [items, count, mid, cardWidth, spacing, curve, tilt, stackFrom]);

  const totalWidth = cardWidth * spacing * Math.max(0, count - 1) + cardWidth;
  const maxCurveY = mid * mid * curve * cardWidth;
  const topPad = lift + 24;
  const containerHeight = cardHeight + maxCurveY + topPad + 24;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const needed = totalWidth + 48;
      setScale(w < needed ? clamp(w / needed, 0.5, 1) : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [totalWidth]);

  const entranceEase = [0.22, 1, 0.36, 1] as const;
  const entranceTransition = (i: number, interactive: boolean) => ({
    duration: interactive ? hoverSpeed : speed,
    delay: shouldShow && !interactive ? i * stagger : 0,
    ease: entranceEase,
    scale: {
      type: "spring" as const,
      stiffness: 260,
      damping: clamp(24 - bounce * 14, 8, 24),
      mass: 0.8,
    },
  });

  return (
    <div
      ref={ref}
      className={`relative mx-auto w-full ${className}`}
      style={{ maxWidth: totalWidth + 48, height: containerHeight * scale }}
    >
      <div
        ref={innerRef}
        className="absolute top-0 origin-top-left"
        style={{
          height: containerHeight,
          width: totalWidth + 48,
          left: "50%",
          marginLeft: -((totalWidth + 48) / 2),
          transform: `scale(${scale})`,
          transformOrigin: "top center",
        }}
        aria-label="Experience gallery"
      >
        {items.map((item, i) => {
          const { x, baseY, rotate, z } = layout[i];
          const isActive = activeIndex === i;
          const isHovered = hovered === i;

          // Entrance initial state
          const initial: TargetAndTransition =
            entrance === "stack"
              ? { opacity: 0, x: 0, y: topPad + 30, rotate: 0, scale: 0.92 }
              : { opacity: 0, x, y: topPad + baseY + 30, rotate: rotate * 0.4, scale: 0.96 };

          const liftAmount = isActive ? lift * 0.55 : isHovered ? lift * 0.35 : 0;
          const spreadAmount = isHovered || isActive ? (layout[i].norm || (i < mid ? -1 : 1)) * spread * 18 : 0;
          const activeScale = isActive ? 1.04 : isHovered ? 1.02 : 1;

          const animate: TargetAndTransition = shouldShow
            ? {
                opacity: 1,
                x: x + spreadAmount,
                y: topPad + baseY - liftAmount,
                rotate,
                scale: activeScale,
              }
            : initial;

          return (
            <motion.button
              key={`${item.src}-${i}`}
              type="button"
              onClick={() => onSelect?.(i)}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="absolute left-1/2 top-0 origin-bottom cursor-pointer border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
              style={{
                width: cardWidth,
                height: cardHeight,
                marginLeft: -cardWidth / 2,
                zIndex: isActive ? 200 : isHovered ? 150 : z,
                borderRadius: radius,
              }}
              initial={initial}
              animate={animate}
              transition={entranceTransition(i, isHovered || isActive)}
              aria-label={item.alt}
              aria-pressed={isActive}
            >
              <div
                className="relative h-full w-full overflow-hidden shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)] transition-[box-shadow,filter] duration-300"
                style={{
                  borderRadius: radius,
                  boxShadow: isActive
                    ? "0 24px 60px -18px rgba(0,0,0,0.75), 0 0 0 2px rgba(102,139,83,0.95)"
                    : isHovered
                    ? "0 22px 55px -18px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.2)"
                    : "0 18px 50px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08)",
                }}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  className={`object-cover transition duration-500 ${isActive ? "scale-[1.03]" : isHovered ? "scale-[1.02]" : ""}`}
                  sizes={`${cardWidth}px`}
                />
                <div
                  className={`absolute inset-0 transition duration-300 ${
                    isActive ? "bg-black/0" : isHovered ? "bg-black/0" : "bg-black/10"
                  }`}
                />
                {isActive && (
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
                )}
                {showTitle && item.title && (
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-xs font-semibold text-white drop-shadow">{item.title}</p>
                  </div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
