// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastSpy = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/motion/animated-toast-stack", () => ({ toast: toastSpy }));

import { ActionForm } from "./action-form";

beforeEach(() => {
  toastSpy.success.mockReset();
  toastSpy.error.mockReset();
});

describe("ActionForm", () => {
  it("submits the form's fields to the action and shows a toast with the success message", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true, message: "Grupo criado." });
    render(
      <ActionForm action={action}>
        <input name="name" defaultValue="Logística" aria-label="Nome" />
        <button type="submit">Criar</button>
      </ActionForm>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Criar" }));

    await waitFor(() => expect(toastSpy.success).toHaveBeenCalledWith("Grupo criado."));
    expect((action.mock.calls[0][0] as FormData).get("name")).toBe("Logística");
  });

  it("shows the error in a toast when the action refuses", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Você não tem permissão para isso." });
    render(
      <ActionForm action={action}>
        <button type="submit">Excluir</button>
      </ActionForm>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(toastSpy.error).toHaveBeenCalledWith("Não foi possível concluir", { description: "Você não tem permissão para isso." }));
  });

  it("clears the fields after a success, but keeps them after an error", async () => {
    const action = vi.fn().mockResolvedValueOnce({ ok: false, error: "Nome já em uso." }).mockResolvedValueOnce({ ok: true, message: "Pronto." });
    render(
      <ActionForm action={action}>
        <input name="name" aria-label="Nome" />
        <button type="submit">Salvar</button>
      </ActionForm>,
    );
    const field = screen.getByLabelText("Nome");

    await userEvent.type(field, "Vendas");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(toastSpy.error).toHaveBeenCalledTimes(1));
    expect(field).toHaveValue("Vendas");

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(toastSpy.success).toHaveBeenCalledTimes(1));
    expect(field).toHaveValue("");
  });
});
