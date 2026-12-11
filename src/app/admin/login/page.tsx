import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { LogoMark } from "@/components/store/logo-mark";
import { login } from "./actions";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <LogoMark className="mx-auto mb-4 size-16" />
          <p className="text-2xl font-extrabold tracking-wide">PARA</p>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Pharmacie · Marrakech</p>
          <h1 className="mt-5 text-lg font-semibold">Back-office</h1>
          <p className="text-sm text-slate-500">Connectez-vous pour continuer</p>
        </div>
        <ActionForm action={login} className="space-y-4">
          <TextField label="Identifiant ou e-mail" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          <TextField label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
          <SubmitButton className="btn-primary w-full" pendingText="Connexion…">
            Se connecter
          </SubmitButton>
        </ActionForm>
        <p className="mt-5 text-center text-sm">
          <Link href="/admin/mot-de-passe" className="text-slate-600 underline underline-offset-2 hover:text-black">
            Mot de passe oublié ?
          </Link>
        </p>
      </div>
    </main>
  );
}
