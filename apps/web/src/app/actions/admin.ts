"use server";

import { SCHEDULE_LIMITS, createGroupSchema, createReportSchema, createUserSchema, scheduleSchema } from "@lumen/shared";
import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
import { hasTimeOfDay, utcHour, utcWeekday } from "@/lib/format";

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

type Sent<T> = { ok: true; data: T } | { ok: false; error: string };

const text = (data: FormData, key: string) => String(data.get(key) ?? "");
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

function explain(error: ApiError): string | null {
  switch (error.status) {
    case 400:
      return "Confira os campos do formulário.";
    case 401:
      return "Sua sessão expirou. Entre de novo.";
    case 403:
      return "Você não tem permissão para isso.";
    case 404:
      return "Item não encontrado. Atualize a página.";
    case 409:
      return `Não foi possível concluir: ${error.message}`;
    default:
      return null; // anything else is a real failure and should surface as one
  }
}

async function send<T>(path: string, init: RequestInit): Promise<Sent<T>> {
  try {
    return { ok: true, data: await apiFetch<T>(path, init) };
  } catch (error) {
    const message = error instanceof ApiError ? explain(error) : null;
    if (message) return fail(message);
    throw error;
  }
}

/** Sends one request; on success refreshes the pages that show the data and answers with `message`. */
async function change(path: string, init: RequestInit, message: string, revalidate: string[]): Promise<ActionResult> {
  const sent = await send(path, init);
  if (!sent.ok) return sent;
  for (const page of revalidate) revalidatePath(page);
  return { ok: true, message };
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

// ---- reports -------------------------------------------------------------------------------------------------

export async function createReport(data: FormData): Promise<ActionResult> {
  const parsed = createReportSchema.safeParse({ name: text(data, "name"), description: text(data, "description") || null });
  if (!parsed.success) return fail("Informe o nome do relatório.");
  return change("/reports", json("POST", parsed.data), "Relatório criado.", ["/admin/reports", "/reports"]);
}

export async function updateReport(data: FormData): Promise<ActionResult> {
  const id = text(data, "id");
  const parsed = createReportSchema.safeParse({ name: text(data, "name"), description: text(data, "description") || null });
  if (!parsed.success) return fail("Informe o nome do relatório.");
  return change(`/reports/${id}`, json("PATCH", parsed.data), "Relatório salvo.", [`/admin/reports/${id}`, "/admin/reports", "/reports"]);
}

export async function setReportActive(data: FormData): Promise<ActionResult> {
  const id = text(data, "id");
  const isActive = text(data, "isActive") === "true";
  return change(`/reports/${id}`, json("PATCH", { isActive }), isActive ? "Relatório ativado." : "Relatório desativado.", [
    `/admin/reports/${id}`,
    "/admin/reports",
    "/reports",
  ]);
}

function permissionPath(data: FormData): { reportId: string; path: string } | null {
  const reportId = text(data, "reportId");
  const targetType = text(data, "targetType");
  const targetId = text(data, "targetId");
  if (targetType !== "group" && targetType !== "user") return null;
  return { reportId, path: `/reports/${reportId}/permissions/${targetType === "group" ? "groups" : "users"}/${targetId}` };
}

export async function grantPermission(data: FormData): Promise<ActionResult> {
  const target = permissionPath(data);
  if (!target) return fail("Escolha um grupo ou um usuário.");
  return change(target.path, { method: "PUT" }, "Acesso liberado.", [`/admin/reports/${target.reportId}`, "/admin/reports", "/admin/users"]);
}

export async function revokePermission(data: FormData): Promise<ActionResult> {
  const target = permissionPath(data);
  if (!target) return fail("Escolha um grupo ou um usuário.");
  return change(target.path, { method: "DELETE" }, "Acesso removido.", [`/admin/reports/${target.reportId}`, "/admin/reports", "/admin/users"]);
}

// ---- groups --------------------------------------------------------------------------------------------------

export async function createGroup(data: FormData): Promise<ActionResult> {
  const parsed = createGroupSchema.safeParse({ name: text(data, "name") });
  if (!parsed.success) return fail("Informe o nome do grupo.");
  return change("/groups", json("POST", parsed.data), "Grupo criado.", ["/admin/users"]);
}

export async function renameGroup(data: FormData): Promise<ActionResult> {
  const parsed = createGroupSchema.safeParse({ name: text(data, "name") });
  if (!parsed.success) return fail("Informe o nome do grupo.");
  return change(`/groups/${text(data, "id")}`, json("PATCH", parsed.data), "Grupo renomeado.", ["/admin/users", "/admin/reports"]);
}

export async function deleteGroup(data: FormData): Promise<ActionResult> {
  return change(`/groups/${text(data, "id")}`, { method: "DELETE" }, "Grupo excluído.", ["/admin/users", "/admin/reports"]);
}

export async function addGroupMember(data: FormData): Promise<ActionResult> {
  return change(`/groups/${text(data, "groupId")}/members/${text(data, "userId")}`, { method: "PUT" }, "Membro adicionado.", ["/admin/users", "/admin/reports"]);
}

export async function removeGroupMember(data: FormData): Promise<ActionResult> {
  return change(`/groups/${text(data, "groupId")}/members/${text(data, "userId")}`, { method: "DELETE" }, "Membro removido.", ["/admin/users", "/admin/reports"]);
}

// ---- users ---------------------------------------------------------------------------------------------------

const USER_FIELD_ERRORS: Record<string, string> = {
  name: "Informe o nome.",
  email: "Informe um e-mail válido.",
  password: "A senha precisa ter pelo menos 12 caracteres.",
  role: "Escolha um perfil.",
};

export async function createUser(data: FormData): Promise<ActionResult> {
  const parsed = createUserSchema.safeParse({ name: text(data, "name"), email: text(data, "email"), password: text(data, "password"), role: text(data, "role") });
  if (!parsed.success) return fail(USER_FIELD_ERRORS[String(parsed.error.issues[0].path[0])] ?? "Confira os campos do formulário.");
  return change("/users", json("POST", parsed.data), "Usuário criado.", ["/admin/users"]);
}

export async function updateUserRole(data: FormData): Promise<ActionResult> {
  return change(`/users/${text(data, "id")}`, json("PATCH", { role: text(data, "role") }), "Perfil atualizado.", ["/admin/users"]);
}

export async function deleteUser(data: FormData): Promise<ActionResult> {
  return change(`/users/${text(data, "id")}`, { method: "DELETE" }, "Usuário excluído.", ["/admin/users", "/admin/reports"]);
}

// ---- refresh -------------------------------------------------------------------------------------------------

export async function saveSchedule(data: FormData): Promise<ActionResult> {
  const reportId = text(data, "reportId");
  const frequency = text(data, "frequency");
  const number = (name: string, fallback: number) => (text(data, name) === "" ? fallback : Number(text(data, name)));
  const parsed = scheduleSchema.safeParse({ frequency, hour: number("hour", 0), minute: number("minute", 0), interval: number("interval", 1), weekday: text(data, "weekday") === "" ? undefined : Number(text(data, "weekday")) });
  if (!parsed.success) {
    const field = parsed.error.issues[0].path[0];
    const limits = SCHEDULE_LIMITS[frequency as keyof typeof SCHEDULE_LIMITS];
    if (field === "interval" && limits) return fail(`Use um intervalo de ${limits.min} a ${limits.max}.`);
    if (field === "minute") return fail("Escolha um minuto de 0 a 59.");
    if (field === "hour") return fail("Escolha uma hora de 0 a 23 (horário de Brasília).");
    if (field === "weekday") return fail("Escolha um dia da semana.");
    return fail("Escolha como o relatório será atualizado.");
  }
  // The form speaks Brasília time; the API stores UTC. Only the modes that run at a time of day have an hour.
  const hour = hasTimeOfDay(parsed.data.frequency) ? utcHour(parsed.data.hour) : 0;
  // The weekday moves with the hour: 22:00 on a Saturday in Brasília is already Sunday in UTC.
  const weekday = parsed.data.weekday === undefined ? undefined : utcWeekday(parsed.data.weekday, parsed.data.hour);
  return change(`/reports/${reportId}/refresh/schedule`, json("PUT", { ...parsed.data, hour, weekday }), "Agendamento salvo.", ["/admin/reports"]);
}

export async function clearSchedule(data: FormData): Promise<ActionResult> {
  return change(`/reports/${text(data, "reportId")}/refresh/schedule`, { method: "DELETE" }, "Agendamento removido.", ["/admin/reports"]);
}

export async function runRefresh(data: FormData): Promise<ActionResult> {
  const sent = await send<{ status: "succeeded" | "failed"; simulated: boolean; message?: string | null }>(`/reports/${text(data, "reportId")}/refresh/run`, { method: "POST" });
  if (!sent.ok) return sent;
  revalidatePath("/admin/reports");
  revalidatePath("/reports");
  const run = sent.data;
  if (run.status === "failed") return fail(`A atualização falhou: ${run.message ?? "sem detalhes"}`);
  return { ok: true, message: run.simulated ? "Atualização simulada concluída." : "Atualização concluída." };
}
