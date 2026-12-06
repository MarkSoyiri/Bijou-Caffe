import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Lock } from "lucide-react";

interface CustomerAuthLayoutProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
}

export function CustomerAuthLayout({ title, subtitle, eyebrow = "Welcome to BIJOU", children }: CustomerAuthLayoutProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-black text-brand-black">
      {/* Decorative background shapes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 flex items-center justify-center">
          <Image
            src="/assets/bjlogowhite.png"
            alt=""
            width={900}
            height={900}
            className="h-[min(85vw,900px)] w-[min(85vw,900px)] object-contain opacity-[0.12]"
          />
        </div>
        <div className="absolute -left-[18%] -top-[12%] h-[55vw] w-[55vw] min-h-[320px] min-w-[320px] max-h-[720px] max-w-[720px] rounded-full bg-white/[0.08]" />
        <div className="absolute -right-[10%] -bottom-[18%] h-[60vw] w-[60vw] min-h-[340px] min-w-[340px] max-h-[780px] max-w-[780px] rounded-full bg-white/[0.07]" />
        <svg className="absolute inset-x-0 top-0 h-[42%] w-full text-white" viewBox="0 0 1440 520" preserveAspectRatio="none" fill="currentColor">
          <path d="M0,0 L1440,0 L1440,210 C1220,330 980,360 720,290 C430,210 220,250 0,390 Z" opacity="0.13" />
        </svg>
        <svg className="absolute inset-x-0 bottom-0 h-[46%] w-full text-white" viewBox="0 0 1440 560" preserveAspectRatio="none" fill="currentColor">
          <path d="M0,560 L0,250 C210,120 450,90 720,170 C1010,260 1240,230 1440,110 L1440,560 Z" opacity="0.12" />
        </svg>
        <svg className="absolute -left-10 top-[18%] h-[320px] w-[520px] text-white/10 sm:h-[420px] sm:w-[680px]" viewBox="0 0 680 420" fill="none">
          <path d="M-20 330C120 250 180 120 360 120C500 120 560 210 700 180" stroke="currentColor" strokeWidth="72" strokeLinecap="round" />
        </svg>
        <svg className="absolute -right-16 bottom-[12%] h-[280px] w-[520px] text-white/10 sm:h-[380px] sm:w-[680px]" viewBox="0 0 680 420" fill="none">
          <path d="M-20 260C120 340 220 340 360 270C500 200 560 120 700 140" stroke="currentColor" strokeWidth="72" strokeLinecap="round" />
        </svg>
      </div>

      <div className="relative flex min-h-screen flex-col px-4 py-6 sm:px-6 sm:py-8">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 transition hover:text-white">
            <ArrowLeft size={14} /> Back home
          </Link>
          <Image
            src="/assets/bjlogowhite.png"
            alt="Bijou Caffe"
            width={200}
            height={64}
            priority
            className="hidden h-14 w-auto object-contain sm:block sm:h-16"
          />
        </header>

        <main className="flex flex-1 items-center justify-center py-6 sm:py-8">
          <div className="w-full max-w-[460px]">
            <div className="rounded-[2rem] bg-white px-6 py-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] sm:px-9 sm:py-7">
              <div className="mb-4 text-center">
                <Link href="/menu" className="inline-flex items-center" aria-label="Go to menu">
                  <Image
                    src="/assets/bjlogoblack.png"
                    alt="BIJOU"
                    width={120}
                    height={120}
                    priority
                    className="h-[104px] w-[104px] object-contain sm:h-[120px] sm:w-[120px]"
                  />
                </Link>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
                <h1 className="mt-2 font-display text-[clamp(2rem,4.2vw,3rem)] leading-[0.92] tracking-[0.01em] text-brand-black">{title}</h1>
                {subtitle && <p className="mx-auto mt-2 max-w-sm text-[14px] leading-6 text-muted">{subtitle}</p>}
              </div>

              {children}
            </div>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-white/75"><Lock size={12} /> Encrypted <span aria-hidden="true">·</span> Bijou Caffe</p>
          </div>
        </main>
      </div>
    </div>
  );
}


