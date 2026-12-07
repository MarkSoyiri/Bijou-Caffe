import type { ApiResponse } from "@bijou/shared";

/** Public origin of the deployed API. Used as a fallback for server-side requests. */
const PROD_API_ORIGIN = "https://bijou-caffe-api.vercel.app";

const configuredUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const isAbsoluteUrl = /^https?:\/\//i.test(configuredUrl);

/**
 * Resolve the API base URL.
 *
 * In the browser, production traffic is routed through the Next.js proxy
 * (`/api/v1/*`) so the session cookie is first-party. Mobile Safari/Chrome
 * block third-party cookies, which made sign-in appear to succeed and then
 * bounce straight back to the login page when the API lived on another origin.
 */
function resolveApiBase(): string {
  if (typeof window !== "undefined") {
    if (process.env.NODE_ENV === "production") return "/api/v1";
    return configuredUrl || "http://localhost:4000/api/v1";
  }
  if (isAbsoluteUrl) return configuredUrl;
  return `${PROD_API_ORIGIN}/api/v1`;
}

export const API_BASE_URL = resolveApiBase();

/** Build an absolute (or same-origin) API URL for a path such as `/auth/me`. */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  const data = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !data || !data.ok) {
    const err = data && !data.ok ? data.error : null;
    throw new ApiClientError(res.status, err?.code ?? "UNKNOWN_ERROR", err?.message ?? "Request failed", err?.details);
  }
  return data.data;
}
