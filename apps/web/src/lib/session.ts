import type { Role } from "@lumen/shared";
import { cookies } from "next/headers";
import { cache } from "react";
import { ACCESS_COOKIE, apiUrl } from "./config";

export type Session = { userId: string; role: Role; name: string; email: string };

/**
 * Who is signed in, as the API sees it: the token is checked and the user re-read there, so a changed role or a
 * deactivated account shows up on the next render. Null when there is no valid session.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;

  try {
    const response = await fetch(`${apiUrl()}/auth/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!response.ok) return null;
    const user = (await response.json()) as { id: string; role: Role; name: string; email: string };
    return { userId: user.id, role: user.role, name: user.name, email: user.email };
  } catch {
    return null;
  }
});
