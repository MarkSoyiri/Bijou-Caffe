import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Instrument_Serif, Sora, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { InitialLoader } from "@/components/ui/initial-loader";
import { PwaInstall } from "@/components/pwa/pwa-install";
import { PwaLaunchSplash } from "@/components/pwa/pwa-launch-splash";
import { StandaloneMode } from "@/components/pwa/standalone-mode";

const display = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const accent = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-accent",
  display: "swap",
  style: ["normal", "italic"],
});

const body = Sora({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  applicationName: "BIJOU Caffe",
  title: {
    default: "BIJOU | Premium Food, Delivered",
    template: "%s | BIJOU",
  },
  appleWebApp: {
    capable: true,
    title: "BIJOU Caffe",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  description:
    "BIJOU is a premium food brand in Kumasi, Ghana â€” serving tacos, fried rice, jollof, burgers, chicken, local meals, pastries, snacks, and drinks. Order for delivery or pickup.",
  openGraph: {
    title: "BIJOU | Premium Food, Delivered",
    description:
      "Premium food, made with intention. Explore the BIJOU menu and order your favourites for delivery or pickup in Kumasi.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${accent.variable} ${body.variable} ${manrope.variable}`}>
      <head>
        <link rel="preload" as="image" href="/pwa-splash.jpg" fetchPriority="high" />
        <link rel="apple-touch-startup-image" href="/pwa-splash.jpg" />
      </head>
      <body>
        <PwaLaunchSplash />
        <StandaloneMode />
        <InitialLoader />
        <Providers>
          {children}
          <PwaInstall />
        </Providers>
      </body>
    </html>
  );
}

