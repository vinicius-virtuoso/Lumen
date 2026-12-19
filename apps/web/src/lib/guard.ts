import type { Role } from "@lumen/shared";
import { redirect } from "next/navigation";
import { getSession, type Session } from "./session";

/** For pages: the signed-in session if its role is allowed, otherwise a redirect (the API enforces the same rules on every call). */
export async function requireRole(...roles: Role[]): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!roles.includes(session.role)) redirect("/reports");
  return session;
}
