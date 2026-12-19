// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { glassMock } from "@/test/glass-mock";

vi.mock("@/components/glass", () => glassMock);
vi.mock("@/app/actions/auth", () => ({ signIn: vi.fn(), demoSignIn: vi.fn(), signOut: vi.fn() }));

import LoginPage from "./page";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("login page", () => {
  it("shows three demo buttons (administrador, gestor, usuário) only when demo mode is on", () => {
    vi.stubEnv("DEMO_MODE", "true");

    render(<LoginPage />);

    expect(screen.getByRole("button", { name: /administrador/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /gestor/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /usuário/i })).toBeInTheDocument();
  });

  it("shows no demo buttons when demo mode is off", () => {
    vi.stubEnv("DEMO_MODE", "false");

    render(<LoginPage />);

    expect(screen.queryByRole("button", { name: /administrador|gestor|usuário/i })).not.toBeInTheDocument();
  });

  it("always shows the email and password form", () => {
    vi.stubEnv("DEMO_MODE", "false");

    render(<LoginPage />);

    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute("type", "email");
    expect(screen.getByLabelText(/senha/i)).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
  });
});
