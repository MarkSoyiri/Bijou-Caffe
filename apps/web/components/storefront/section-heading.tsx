import type { ReactNode } from "react";
import { Reveal } from "./reveal";

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
  light?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className = "",
  light = false,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <Reveal className={`${className}`}>
      <div className={`flex flex-col gap-6 ${centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"}`}>
        <div className={`max-w-2xl ${centered ? "mx-auto" : ""}`}>
          {eyebrow && (
            <p className={`eyebrow ${light ? "text-white/60" : ""}`}>
              
              {eyebrow}
            </p>
          )}
          <h2 className={`display-lg mt-4 text-balance ${light ? "text-white" : "text-brand-black"}`}>{title}</h2>
          {description && (
            <p className={`mt-5 max-w-xl text-[15px] leading-7 ${centered ? "mx-auto" : ""} ${light ? "text-white/65" : "text-muted"}`}>
              {description}
            </p>
          )}
        </div>
        {action && <div className={`shrink-0 ${centered ? "mx-auto" : ""}`}>{action}</div>}
      </div>
    </Reveal>
  );
}
