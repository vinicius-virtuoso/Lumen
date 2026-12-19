"use server";

import { demoLoginSchema, loginSchema } from "@lumen/shared";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, REFRESH_COOKIE, apiUrl } from "@/lib/config";
import { sessionCookies, type TokenPair } from "@/lib/session-cookies";

export type LoginState = { error: string } | null;

async function startSession(path: string, body: unknown, messages: Record<number, string>): Promise<LoginState> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { error: "Não foi possível falar com o servidor. Tente novamente em instantes." };
  }

  if (!response.ok) return { error: messages[response.status] ?? "Não foi possível entrar. Tente novamente." };

  const store = await cookies();
  for (const cookie of sessionCookies((await response.json()) as TokenPair)) store.set(cookie);
  return redirect("/reports");
}

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Informe e-mail e senha." };

  return startSession("/auth/login", parsed.data, {
    401: "E-mail ou senha incorretos.",
    429: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.",
  });
}

/** One-click sessions for the public demo. The API answers 404 unless it runs with DEMO_MODE=true. */
export async function demoSignIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = demoLoginSchema.safeParse({ role: formData.get("role") });
  if (!parsed.success) return { error: "Perfil de demonstração inválido." };

  return startSession("/auth/demo", parsed.data, {
    404: "A demonstração não está ativada neste ambiente.",
    429: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.",
  });
}

export async function signOut(): Promise<never> {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    // Best effort: the visitor is signed out here even if the API is down; the token then simply expires.
    await fetch(`${apiUrl()}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    }).catch(() => undefined);
  }

  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  redirect("/login");
}
