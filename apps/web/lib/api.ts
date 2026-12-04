import type { ApiResponse } from "@bijou/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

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
  const res = await fetch(`${API_URL}${path}`, {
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
