import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { login } from "./actions";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-brand-600 text-2xl font-bold text-white">
            +
          </div>
          <h1 className="text-xl font-semibold">Back-office</h1>
          <p className="text-sm text-slate-500">Connectez-vous pour continuer</p>
        </div>
        <ActionForm action={login} className="space-y-4">
          <TextField label="Identifiant ou e-mail" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          <TextField label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
          <SubmitButton className="btn-primary w-full" pendingText="Connexion…">
            Se connecter
          </SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
