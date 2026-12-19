import { cookies } from "next/headers";
import { ACCESS_COOKIE, apiUrl } from "./config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the Nest API from the server with the visitor's access token. Throws `ApiError` for non-2xx answers. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(`${apiUrl()}${path}`, { ...init, headers, cache: "no-store" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join(", ") : (body?.message ?? response.statusText);
    throw new ApiError(response.status, message);
  }
  // Several routes answer 200 or 204 with no body; JSON.parse("") would throw.
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}
