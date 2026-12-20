"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "@/components/motion/animated-toast-stack";
import { TooltipProvider } from "@/components/motion/tooltip";
import { LocaleProvider } from "@/lib/i18n";
import { ptMessages } from "@/lib/messages-pt";

/** Theme (light, dark or the system's), Portuguese strings for the beUI components, tooltips and the toast stack. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <LocaleProvider locale="pt-BR" messages={ptMessages}>
        <TooltipProvider>
          {children}
          <Toaster position="bottom-right" />
        </TooltipProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
