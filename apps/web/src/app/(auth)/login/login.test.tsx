// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { glassMock } from "@/test/glass-mock";

vi.mock("@/components/glass", () => glassMock);
vi.mock("@/app/actions/auth", () => ({ signIn: vi.fn(), signOut: vi.fn() }));

import LoginPage from "./page";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("login page", () => {
  it("lists the test accounts with their e-mail, role and password only when demo mode is on", () => {
    vi.stubEnv("DEMO_MODE", "true");

    render(<LoginPage />);

    for (const email of ["demo.admin@lumen.demo", "demo.gestor@lumen.demo", "demo.usuario@lumen.demo"]) {
      expect(screen.getByText(email)).toBeInTheDocument();
    }
    expect(screen.getByText(/administrador/i)).toBeInTheDocument();
    expect(screen.getAllByText("lumen-demo").length).toBeGreaterThan(0);
  });

  it("lists no accounts when demo mode is off", () => {
    vi.stubEnv("DEMO_MODE", "false");

    render(<LoginPage />);

    expect(screen.queryByText(/@lumen\.demo/)).not.toBeInTheDocument();
    expect(screen.queryByText("lumen-demo")).not.toBeInTheDocument();
  });

  it("has a single sign-in button, whatever the mode, and no one-click role buttons", () => {
    vi.stubEnv("DEMO_MODE", "true");

    render(<LoginPage />);

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
  });

  it("always shows the email and password form", () => {
    vi.stubEnv("DEMO_MODE", "false");

    render(<LoginPage />);

    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute("type", "email");
    expect(screen.getByLabelText(/senha/i)).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
  });
});
