import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./stores/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Preserved legacy tokens for any remaining admin/rider references.
        bijou: {
          green: "#668B53",
          black: "#080808",
          white: "#FFFFFF",
          cream: "#F5F5F2",
          espresso: "#1A1A1A",
        },
        // New BIJOU design system (black / white / green accent).
        brand: {
          black: "#080808",
          white: "#FFFFFF",
          offwhite: "#F5F5F2",
          muted: "#858585",
          line: "rgba(255,255,255,0.12)",
          "line-dark": "rgba(8,8,8,0.1)",
        },
        accent: {
          DEFAULT: "#668B53",
          soft: "#7FA06A",
          deep: "#4E6E3E",
          pale: "#EAF0E6",
        },
        // Compatibility aliases so existing storefront components still resolve.
        cream: {
          DEFAULT: "#F5F5F2",
          light: "#FFFFFF",
          deep: "#EBEBE7",
        },
        paper: "#FFFFFF",
        ink: "#080808",
        espresso: "#1A1A1A",
        muted: "#858585",
        forest: {
          DEFAULT: "#668B53",
          deep: "#4E6E3E",
          light: "#7FA06A",
        },
        leaf: {
          DEFAULT: "#668B53",
          soft: "#CFE0C6",
          pale: "#EAF0E6",
        },
        clay: "#668B53",
        sand: "#F0F0EC",
        line: "rgba(8, 8, 8, 0.1)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Bebas Neue", "Impact", "sans-serif"],
        accent: ["var(--font-accent)", "Instrument Serif", "Georgia", "serif"],
        body: ["var(--font-body)", "Sora", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
        "6xl": "3rem",
        "7xl": "4rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(8,8,8,0.04), 0 24px 70px -36px rgba(8,8,8,0.22)",
        lift: "0 36px 90px -44px rgba(8,8,8,0.35)",
        float: "0 22px 50px -24px rgba(8,8,8,0.28)",
        glow: "0 0 0 1px rgba(102,139,83,0.18), 0 24px 60px -30px rgba(102,139,83,0.35)",
        inset: "inset 0 1px 0 rgba(255, 255, 255, 0.7)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(var(--float-rotate, 0deg))" },
          "50%": { transform: "translate3d(0, -14px, 0) rotate(var(--float-rotate, 0deg))" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(var(--float-rotate, 0deg))" },
          "50%": { transform: "translate3d(6px, -22px, 0) rotate(calc(var(--float-rotate, 0deg) + 4deg))" },
        },
        steam: {
          "0%": { opacity: "0", transform: "translateY(8px) scaleX(0.9)" },
          "35%": { opacity: "0.55" },
          "100%": { opacity: "0", transform: "translateY(-34px) scaleX(1.15)" },
        },
        marquee: {
          "0%": { transform: "translate3d(0, 0, 0)" },
          "100%": { transform: "translate3d(-50%, 0, 0)" },
        },
        spinSlow: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.04)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        revealUp: {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "floatSlow 9s ease-in-out infinite",
        steam: "steam 4.5s ease-out infinite",
        marquee: "marquee 32s linear infinite",
        "spin-slow": "spinSlow 26s linear infinite",
        "pulse-soft": "pulseSoft 5s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
        "reveal-up": "revealUp 0.8s cubic-bezier(0.22,1,0.36,1) both",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
