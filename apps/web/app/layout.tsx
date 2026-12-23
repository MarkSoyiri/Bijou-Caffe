import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { InitialLoader } from "@/components/ui/initial-loader";
import { PwaInstall } from "@/components/pwa/pwa-install";
import { PwaLaunchSplash } from "@/components/pwa/pwa-launch-splash";
import { StandaloneMode } from "@/components/pwa/standalone-mode";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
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
    "BIJOU is a premium food brand in Kumasi, Ghana - serving tacos, fried rice, jollof, burgers, chicken, local meals, pastries, snacks, and drinks. Order for delivery or pickup.",
  openGraph: {
    title: "BIJOU | Premium Food, Delivered",
    description:
      "Premium food, made with intention. Explore the BIJOU menu and order your favourites for delivery or pickup in Kumasi.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#080808",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable}>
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
