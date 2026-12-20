"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/motion/button/base";

export function SignOutButton() {
  return (
    <Button variant="ghost" size="sm" className="flex-1 justify-center" onClick={() => signOut()}>
      <LogOut aria-hidden className="size-4" />
      Sair
    </Button>
  );
}
