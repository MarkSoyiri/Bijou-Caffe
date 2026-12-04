"use client";

import Image from "next/image";
import { useRef, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { images } from "@/lib/images";

export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 120, damping: 18 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 120, damping: 18 });

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [30, -40]);
  const ringY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }
  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className="relative mx-auto w-full max-w-[640px] perspective-1200">
      <motion.div aria-hidden="true" style={{ y: ringY }} className="absolute -right-8 -top-10 h-64 w-64 rounded-full border border-accent/25 sm:h-80 sm:w-80" />
      <motion.div aria-hidden="true" style={{ y: ringY }} className="absolute -right-2 -top-4 h-64 w-64 rounded-full border border-white/10 sm:h-80 sm:w-80" />
      <div aria-hidden="true" className="absolute -left-10 bottom-10 h-40 w-40 rounded-full bg-accent/15 blur-3xl" />

      <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative">
        <motion.div style={{ y, z: 20 }} className="relative">
          <div className="relative aspect-[4/4.7] overflow-hidden rounded-[2rem] border border-white/10 bg-[#111] shadow-lift sm:rounded-[2.5rem]">
            <Image
              src={images.burgerClose}
              alt="A premium BIJOU burger layered with fresh ingredients"
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 45vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-black/5 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-black/20 via-transparent to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7">
              <p className="font-display text-[clamp(2.2rem,4vw,3.5rem)] leading-[0.9] tracking-[0.01em] text-white">
                Built bold.
                <br />
                <span className="font-accent italic tracking-[-0.02em] text-white/80">Served fresh.</span>
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ z: 50 }}
          className="absolute -right-3 top-8 hidden h-24 w-24 items-center justify-center rounded-full border border-accent/40 bg-brand-black/80 backdrop-blur sm:flex sm:h-28 sm:w-28"
          {...(reduce ? {} : { animate: { rotate: 360 }, transition: { duration: 24, repeat: Infinity, ease: "linear" } })}
        >
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
            <defs>
              <path id="hero-ring" d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
            </defs>
            <text fill="rgba(255,255,255,0.72)" fontSize="10.5" fontWeight="600" letterSpacing="3.2">
              <textPath href="#hero-ring">BIJOU • PREMIUM FOOD • BIJOU • PREMIUM FOOD • </textPath>
            </text>
          </svg>
          <span className="font-display text-2xl text-accent">B</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
