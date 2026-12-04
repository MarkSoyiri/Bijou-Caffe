import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "accent" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-black text-white shadow-[0_16px_36px_-22px_rgba(8,8,8,0.75)] hover:bg-accent",
  secondary:
    "bg-brand-offwhite text-brand-black border border-line hover:bg-white",
  ghost: "bg-transparent text-brand-black hover:bg-brand-offwhite",
  accent: "bg-accent text-white shadow-[0_16px_36px_-22px_rgba(102,139,83,0.65)] hover:bg-accent-deep",
  outline: "border border-brand-black/15 bg-transparent text-brand-black hover:border-brand-black hover:bg-brand-black hover:text-white",
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-sm",
  icon: "h-11 w-11 p-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[0.01em] transition-all duration-300 ease-editorial active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  ),
);
Button.displayName = "Button";
