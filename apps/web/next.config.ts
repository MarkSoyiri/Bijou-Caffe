import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_PROD_API_ORIGIN = "https://bijou-caffe-api.vercel.app";

function stripApiPath(value: string) {
  return value.trim().replace(/\/+$/, "").replace(/\/api\/v1$/i, "");
}

/**
 * Origin that `/api/v1/*` requests are proxied to.
 *
 * The browser always talks to the web origin so the session cookie is
 * first-party (mobile browsers block third-party cookies). This resolves the
 * upstream from `API_PROXY_TARGET`, then `NEXT_PUBLIC_API_URL`, then the known
 * production API origin, so a missing env var can no longer silently disable
 * the proxy.
 */
function resolveApiOrigin(): string {
  if (process.env.API_PROXY_TARGET) return stripApiPath(process.env.API_PROXY_TARGET);

  const configured = process.env.NEXT_PUBLIC_API_URL ?? "";
  if (/^https?:\/\//i.test(configured)) return stripApiPath(configured);

  if (process.env.NODE_ENV === "production") return DEFAULT_PROD_API_ORIGIN;
  return "";
}

const nextConfig: NextConfig = {
  transpilePackages: ["@bijou/shared"],
  outputFileTracingRoot: path.join(__dirname, "../../"),
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    const origin = resolveApiOrigin();
    if (!origin) return [];
    return [
      {
        source: "/api/v1/:path*",
        destination: `${origin}/api/v1/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};

export default nextConfig;
