"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Logout01Icon } from "@hugeicons/core-free-icons";
import { GlassButton } from "@/components/liquid-glass";
import { signOut } from "@/app/actions/auth";

/** Glass is for controls: this is the one glass element of the sidebar, tinted because the panel behind it is flat. */
export function SignOutButton() {
  return (
    <GlassButton
      material="tinted"
      size="md"
      className="w-full bg-surface-raised text-foreground"
      icon={<HugeiconsIcon icon={Logout01Icon} />}
      iconPosition="start"
      onClick={() => signOut()}
    >
      Sair
    </GlassButton>
  );
}
