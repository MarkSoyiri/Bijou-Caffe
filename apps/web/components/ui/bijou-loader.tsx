import Image from "next/image";

import type { AnimationEventHandler } from "react";

type BijouLoaderProps = {
  /** Use "overlay" for fixed full-screen; "contained" for section-level. */
  variant?: "overlay" | "contained";
  exiting?: boolean;
  className?: string;
  onAnimationEnd?: AnimationEventHandler<HTMLDivElement>;
};

export function BijouLoader({ variant = "overlay", exiting = false, className = "", onAnimationEnd }: BijouLoaderProps) {
  const base =
    variant === "overlay"
      ? "fixed inset-0 z-[10000] flex min-h-screen items-center justify-center"
      : "relative flex min-h-[320px] w-full items-center justify-center";

  return (
    <div
      className={`bijou-loader ${base} ${exiting ? "bijou-loader-exit" : ""} ${className}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Bijou Caffe"
      onAnimationEnd={onAnimationEnd}
    >
      <div className="bijou-loader-logo">
        <Image
          src="https://res.cloudinary.com/cubiglnr/image/upload/v1796437964/bijou-caffe/site-media/bjlogowhite.png"
          alt="BIJOU Caffe"
          width={400}
          height={400}
          priority
          className="h-auto w-[140px] sm:w-[170px] md:w-[200px] select-none"
        />
      </div>
    </div>
  );
}
