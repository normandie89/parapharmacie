import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { LogoMark } from "@/components/store/logo-mark";
import { requestReset } from "./actions";

export const metadata: Metadata = { title: "Mot de passe oublié", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <LogoMark className="mx-auto mb-4 size-14" />
          <h1 className="text-lg font-semibold">Mot de passe oublié</h1>
          <p className="text-sm text-slate-500">Recevez par e-mail un lien pour choisir un nouveau mot de passe.</p>
        </div>
        <ActionForm action={requestReset} className="space-y-4">
          <TextField label="Identifiant ou e-mail" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          <SubmitButton className="btn-primary w-full" pendingText="Envoi…">
            Envoyer le lien
          </SubmitButton>
        </ActionForm>
        <p className="mt-6 text-center text-sm">
          <Link href="/admin" className="underline underline-offset-2">Retour à la connexion</Link>
        </p>
      </div>
    </main>
  );
}
