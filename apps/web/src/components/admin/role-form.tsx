"use client";

import { useState } from "react";
import { updateUserRole } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { Button } from "@/components/motion/button/base";
import { FormSelect, type FormSelectOption } from "@/components/ui/form-select";

/** Role picker for one user. Saving stays explicit (it changes what the person can do) but is off until the role differs. */
export function RoleForm({ id, name, role, options }: { id: string; name: string; role: string; options: FormSelectOption[] }) {
  const [chosen, setChosen] = useState(role);

  return (
    <ActionForm action={updateUserRole} resetOnSuccess={false} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <FormSelect label={`Perfil de ${name}`} hideLabel name="role" defaultValue={role} options={options} className="w-44" onChange={setChosen} />
      <Button type="submit" variant="outline" size="sm" disabled={chosen === role}>
        Salvar
      </Button>
    </ActionForm>
  );
}
