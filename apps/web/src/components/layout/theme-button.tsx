"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/motion/button/base";
import { useThemeToggle } from "@/components/motion/theme-toggle";

/** The theme switch as a full button (icon and words), like "Sair" beside it; the label names what a click does. */
export function ThemeButton() {
  const { isDark, toggle } = useThemeToggle({ variant: "circle", start: "center" });
  const Icon = isDark ? Sun : Moon;
  return (
    <Button variant="ghost" size="sm" className="flex-1 justify-center" onClick={toggle}>
      <Icon aria-hidden className="size-4" />
      {isDark ? "Tema claro" : "Tema escuro"}
    </Button>
  );
}
