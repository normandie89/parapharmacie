import type { AdminUser } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Checkbox, FormSection, SelectField, TextField } from "@/components/admin/fields";
import { ROLE, options } from "@/lib/labels";
import { saveUser } from "./actions";

export function UserForm({ user }: { user?: Pick<AdminUser, "id" | "name" | "email" | "role" | "active"> }) {
  return (
    <ActionForm action={saveUser} className="max-w-xl">
      {user && <input type="hidden" name="id" value={user.id} />}
      <FormSection title="Utilisateur">
        <TextField label="Nom" name="name" required defaultValue={user?.name} />
        <TextField label="Identifiant ou e-mail" name="email" required autoCapitalize="none" spellCheck={false} defaultValue={user?.email} hint="Ce que la personne tape pour se connecter, par ex. admin." />
        <TextField
          label={user ? "Nouveau mot de passe" : "Mot de passe"}
          name="password"
          type="password"
          autoComplete="new-password"
          required={!user}
          minLength={10}
          hint={user ? "Laisser vide pour ne pas le changer." : "10 caractères minimum."}
        />
        <SelectField
          label="Rôle"
          name="role"
          defaultValue={user?.role ?? "EDITOR"}
          options={options(ROLE)}
          hint="Super admin : tout · Gestionnaire : commandes + formulaires · Éditeur : catalogue + blog"
        />
        <Checkbox name="active" label="Compte actif" defaultChecked={user?.active ?? true} />
        <SubmitButton />
      </FormSection>
    </ActionForm>
  );
}
