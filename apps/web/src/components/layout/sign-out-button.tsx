"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/motion/button/base";

export function SignOutButton() {
  return (
    <Button variant="outline" size="sm" className="flex-1 justify-center border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => signOut()}>
      <LogOut aria-hidden className="size-4" />
      Sair
    </Button>
  );
}
