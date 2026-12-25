import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { readSiteSettings } from "@/lib/site-settings";
import { emailConfigured, telegramConfigured } from "@/lib/notify";
import { Badge, PageHeader } from "@/components/admin/ui";
import { Checkbox, FormSection, SelectField, TextField } from "@/components/admin/fields";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { detectTelegramChat, saveAlerts, saveShipping, saveShopDetails, saveTracking, sendTestAlert } from "./actions";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireAdmin("settings");
  const s = await readSiteSettings();
  const email = emailConfigured();
  const telegram = telegramConfigured();

  return (
    <>
      <PageHeader title="Paramètres" description="Coordonnées affichées sur le site, alertes de commandes et sauvegarde." />

      <div className="grid gap-6 lg:grid-cols-2">
        <ActionForm action={saveShopDetails} className="space-y-6">
          <FormSection title="Coordonnées de la boutique" description="Affichées dans le pied de page, la page contact, la FAQ et le bouton WhatsApp.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Téléphone affiché" name="phone" defaultValue={s.phone} required />
              <TextField label="WhatsApp" name="whatsapp" defaultValue={s.whatsapp} hint="Le numéro qui reçoit les messages, ex : 212669906231" required />
            </div>
            <TextField label="Email" name="email" type="email" defaultValue={s.email} />
            <TextField label="Adresse" name="address" defaultValue={s.address} />
            <TextField label="Lien Google Maps" name="mapsUrl" defaultValue={s.mapsUrl} placeholder="https://maps.app.goo.gl/…" />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Horaires (français)" name="hoursFr" defaultValue={s.hoursFr} placeholder="Du lundi au samedi · 9h–20h" />
              <TextField label="Horaires (arabe)" name="hoursAr" dir="rtl" defaultValue={s.hoursAr} placeholder="من الإثنين إلى السبت · 9h–20h" />
            </div>
            <TextField label="ICE" name="ice" defaultValue={s.ice} hint="Identifiant de l'entreprise, affiché dans le pied de page s'il est rempli" />
            <SubmitButton>Enregistrer les coordonnées</SubmitButton>
          </FormSection>
        </ActionForm>

        <div className="space-y-6">
          <FormSection title="Suivi des visites" description="Google Tag Manager se charge sur toutes les pages du site (français et arabe), pas dans l'administration.">
            <ActionForm action={saveTracking} className="space-y-4">
              <TextField
                label="Google Tag Manager : identifiant du conteneur"
                name="gtmId"
                defaultValue={s.gtmId}
                placeholder="GTM-ABC1234"
                hint="Dans Tag Manager, l'identifiant en haut de l'écran. Collez seulement l'identifiant, pas le code. Vide = désactivé."
              />
              <SubmitButton>Enregistrer</SubmitButton>
            </ActionForm>
          </FormSection>

          <FormSection
            title="Livraison et retours"
            description="Envoyés à Google avec les produits qui ont un prix (fiches marchands dans Search Console). Laissez vide ce que vous ne voulez pas indiquer."
          >
            <ActionForm action={saveShipping} className="space-y-4">
              <TextField
                label="Frais de livraison (MAD, partout au Maroc)"
                name="deliveryFee"
                defaultValue={s.deliveryFee}
                inputMode="decimal"
                placeholder="ex : 30"
                hint="0 = livraison gratuite. Vide = non indiqué à Google."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Délai minimum (jours)" name="deliveryDaysMin" type="number" min={0} max={30} defaultValue={String(s.deliveryDaysMin)} />
                <TextField label="Délai maximum (jours)" name="deliveryDaysMax" type="number" min={0} max={60} defaultValue={String(s.deliveryDaysMax)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Retour possible sous (jours)" name="returnDays" type="number" min={0} max={365} defaultValue={String(s.returnDays)} hint="0 = pas de retour." />
                <SelectField
                  label="Frais de retour"
                  name="returnFees"
                  defaultValue={s.returnFees}
                  placeholder="Non indiqué à Google"
                  options={[
                    { value: "free", label: "Gratuits pour le client" },
                    { value: "customer", label: "À la charge du client" },
                  ]}
                />
              </div>
              <SubmitButton>Enregistrer</SubmitButton>
            </ActionForm>
          </FormSection>

          <FormSection title="Alertes" description="Recevez chaque nouvelle commande et chaque message du site par email et/ou sur Telegram.">
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge tone={email ? "dark" : "outline"}>Email {email ? "configuré" : "non configuré"}</Badge>
              <Badge tone={telegram ? "dark" : "outline"}>Telegram {telegram ? "configuré" : "non configuré"}</Badge>
            </div>
            <ActionForm action={saveAlerts} className="space-y-4">
              <TextField
                label="Envoyer les emails à"
                name="notifyEmail"
                defaultValue={s.notifyEmail}
                placeholder={process.env.SMTP_USER || "vous@exemple.com"}
                hint="Plusieurs adresses : séparez-les par des virgules. Vide = l'adresse d'envoi."
              />
              <TextField label="Telegram : identifiant de conversation" name="telegramChatId" defaultValue={s.telegramChatId} hint="Rempli automatiquement avec le bouton « Relier Telegram »." />
              <div className="flex flex-col gap-2">
                <Checkbox label="Alerte pour chaque nouvelle commande" name="notifyOrders" defaultChecked={s.notifyOrders} />
                <Checkbox label="Alerte pour chaque message ou demande de prix" name="notifyMessages" defaultChecked={s.notifyMessages} />
              </div>
              <SubmitButton>Enregistrer les alertes</SubmitButton>
            </ActionForm>
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <ActionForm action={sendTestAlert}>
                <SubmitButton className="btn-secondary" pendingText="Envoi…">Envoyer un test</SubmitButton>
              </ActionForm>
              {telegram && (
                <ActionForm action={detectTelegramChat}>
                  <SubmitButton className="btn-secondary" pendingText="Recherche…">Relier Telegram</SubmitButton>
                </ActionForm>
              )}
            </div>
            <details className="text-sm text-slate-600">
              <summary className="cursor-pointer font-medium text-slate-800">Comment activer les alertes</summary>
              <div className="mt-3 space-y-3">
                <p>
                  <strong>Email</strong> : sur l&apos;hébergement, ajoutez les variables d&apos;environnement <code>SMTP_HOST</code> (ex :
                  smtp.hostinger.com), <code>SMTP_PORT</code> (465), <code>SMTP_USER</code> (l&apos;adresse email d&apos;envoi) et{" "}
                  <code>SMTP_PASS</code> (son mot de passe), puis redéployez.
                </p>
                <p>
                  <strong>Telegram</strong> : dans Telegram, écrivez à @BotFather, envoyez <code>/newbot</code> et suivez les étapes. Ajoutez le
                  jeton reçu dans la variable <code>TELEGRAM_BOT_TOKEN</code> et redéployez. Ouvrez ensuite votre bot, envoyez-lui
                  « bonjour », puis cliquez sur « Relier Telegram ».
                </p>
              </div>
            </details>
          </FormSection>

          <FormSection title="Sauvegarde" description="Copie complète des données (produits, collections, commandes, clients, messages, pages, articles). Les mots de passe ne sont pas inclus.">
            <a href="/admin/settings/backup" className="btn-primary inline-flex">Télécharger une sauvegarde</a>
            <p className="text-xs text-slate-500">
              À faire régulièrement, par exemple une fois par semaine, et à garder sur votre ordinateur. Les images envoyées sont stockées
              sur le serveur et ne font pas partie de ce fichier.
            </p>
          </FormSection>
        </div>
      </div>
    </>
  );
}
