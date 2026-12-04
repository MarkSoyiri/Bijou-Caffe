import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-brand-offwhite px-6 py-16 text-brand-black">
      <div className="mx-auto max-w-md rounded-[2rem] border border-brand-black/10 bg-white p-8 shadow-soft">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center" aria-label="BIJOU home">
            <Image
              src="/assets/bjlogoblack.png"
              alt="BIJOU"
              width={180}
              height={180}
              priority
              className="h-[160px] w-[160px] object-contain sm:h-[184px] sm:w-[184px]"
            />
          </Link>
          <h1 className="mt-4 font-display text-4xl tracking-[0.01em]">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
