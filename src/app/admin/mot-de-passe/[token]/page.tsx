import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { LogoMark } from "@/components/store/logo-mark";
import { MIN_PASSWORD } from "@/lib/auth";
import { resetLinkValid, resetPassword } from "../actions";

export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: PageProps<"/admin/mot-de-passe/[token]">) {
  const { token } = await params;
  const valid = await resetLinkValid(token);
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <LogoMark className="mx-auto mb-4 size-14" />
          <h1 className="text-lg font-semibold">Nouveau mot de passe</h1>
        </div>
        {valid ? (
          <ActionForm action={resetPassword} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <TextField label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required hint={`Au moins ${MIN_PASSWORD} caractères.`} />
            <TextField label="Confirmer le mot de passe" name="confirm" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
            <SubmitButton className="btn-primary w-full" pendingText="Enregistrement…">
              Enregistrer et se connecter
            </SubmitButton>
          </ActionForm>
        ) : (
          <p className="text-center text-sm text-slate-600">
            Ce lien n&apos;est plus valable (il expire après 30 minutes et ne sert qu&apos;une fois).{" "}
            <Link href="/admin/mot-de-passe" className="font-medium underline underline-offset-2">Demander un nouveau lien</Link>
          </p>
        )}
      </div>
    </main>
  );
}
