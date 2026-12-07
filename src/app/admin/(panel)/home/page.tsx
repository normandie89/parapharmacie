import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { readHome } from "@/lib/home-content";
import type { HomeContent } from "@/content/home";
import { PageHeader } from "@/components/admin/ui";
import { Checkbox } from "@/components/admin/fields";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { RepeatList } from "@/components/admin/repeat-list";
import { resetHome, saveHome } from "./actions";

export const metadata: Metadata = { title: "Page d'accueil" };

type Content = { fr: HomeContent; ar: HomeContent };

function get(obj: unknown, path: string): string {
  const v = path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
  return typeof v === "string" ? v : "";
}

/** Same field in French and Arabic, side by side */
function Bi({ c, path, label, long }: { c: Content; path: string; label: string; long?: boolean }) {
  const input = (lang: "fr" | "ar") =>
    long ? (
      <textarea className="input" name={`${lang}:${path}`} defaultValue={get(c[lang], path)} rows={4} dir={lang === "ar" ? "rtl" : undefined} />
    ) : (
      <input className="input" name={`${lang}:${path}`} defaultValue={get(c[lang], path)} dir={lang === "ar" ? "rtl" : undefined} />
    );
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{label}</p>
      <div className="grid gap-2 md:grid-cols-2">
        <label className="block">
          <span className="sr-only">{label} (français)</span>
          {input("fr")}
        </label>
        <label className="block">
          <span className="sr-only">{label} (arabe)</span>
          {input("ar")}
        </label>
      </div>
    </div>
  );
}

/** Two-line title */
function Title({ c, path, label = "Titre (ligne 1 / ligne 2)" }: { c: Content; path: string; label?: string }) {
  return (
    <div className="space-y-2">
      <Bi c={c} path={`${path}.0`} label={`${label.replace(" (ligne 1 / ligne 2)", "")} : ligne 1`} />
      <Bi c={c} path={`${path}.1`} label={`${label.replace(" (ligne 1 / ligne 2)", "")} : ligne 2 (en couleur)`} />
    </div>
  );
}

/** Same value for both languages (links, collections) */
function Shared({ c, path, label, hint }: { c: Content; path: string; label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <input className="input" name={`both:${path}`} defaultValue={get(c.fr, path)} placeholder="/catalogue" />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function CollectionSelect({ c, path, collections }: { c: Content; path: string; collections: { slug: string; nameFr: string }[] }) {
  const current = get(c.fr, path);
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">Produits affichés (collection)</span>
      <select className="input" name={`both:${path}`} defaultValue={current}>
        {!collections.some((x) => x.slug === current) && <option value={current}>{current}</option>}
        {collections.map((x) => (
          <option key={x.slug} value={x.slug}>{x.nameFr}</option>
        ))}
      </select>
    </label>
  );
}

function Link2({ c, path, label = "Lien" }: { c: Content; path: string; label?: string }) {
  return (
    <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
      <Bi c={c} path={`${path}.label`} label={`${label} : texte`} />
      <Shared c={c} path={`${path}.href`} label={`${label} : adresse`} />
    </div>
  );
}

function Section({ title, description, children, open }: { title: string; description?: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="card group p-5" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block font-semibold text-slate-900">{title}</span>
          {description && <span className="mt-0.5 block text-sm text-slate-500">{description}</span>}
        </span>
        <span className="text-xl text-slate-400 group-open:rotate-45">+</span>
      </summary>
      <div className="mt-5 space-y-4">{children}</div>
    </details>
  );
}

export default async function HomeEditorPage() {
  await requireAdmin("home");
  const [{ fr, ar, bar, stored }, collections] = await Promise.all([
    readHome(),
    db.collection.findMany({ where: { active: true }, orderBy: { nameFr: "asc" }, select: { slug: true, nameFr: true } }),
  ]);
  const c: Content = { fr, ar };
  const edited = Boolean(stored.fr || stored.ar || stored.bar);

  return (
    <>
      <PageHeader
        title="Page d'accueil"
        description="Textes de la page d'accueil et bandeau du haut, en français (à gauche) et en arabe (à droite). Liens dans les textes : [texte](/adresse)."
        actions={
          <a className="btn-secondary" href="/" target="_blank" rel="noreferrer">
            Voir la page
          </a>
        }
      />

      <ActionForm action={saveHome} className="space-y-4">
        <Section title="Bandeau du haut" description="La ligne noire tout en haut du site : idéale pour annoncer une promotion." open>
          <Checkbox label="Afficher le bandeau" name="bar.enabled" defaultChecked={bar.enabled} />
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Texte en gras</p>
            <div className="grid gap-2 md:grid-cols-2">
              <input className="input" name="bar.titleFr" defaultValue={bar.titleFr} aria-label="Texte en gras (français)" />
              <input className="input" name="bar.titleAr" defaultValue={bar.titleAr} dir="rtl" aria-label="Texte en gras (arabe)" />
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Texte</p>
            <div className="grid gap-2 md:grid-cols-2">
              <input className="input" name="bar.textFr" defaultValue={bar.textFr} aria-label="Texte (français)" />
              <input className="input" name="bar.textAr" defaultValue={bar.textAr} dir="rtl" aria-label="Texte (arabe)" />
            </div>
          </div>
          <label className="block max-w-sm">
            <span className="mb-1 block text-sm font-medium text-slate-700">Lien (optionnel)</span>
            <input className="input" name="bar.href" defaultValue={bar.href} placeholder="/catalogue" />
            <span className="mt-1 block text-xs text-slate-500">Rend tout le bandeau cliquable, par exemple vers une collection en promotion.</span>
          </label>
        </Section>

        <Section title="Google (SEO)" description="Titre et description de la page d'accueil dans les résultats de recherche.">
          <Bi c={c} path="meta.title" label="Meta title" />
          <Bi c={c} path="meta.description" label="Meta description" long />
        </Section>

        <Section title="Bannière principale" description="Le grand titre sur la vidéo, en haut de la page.">
          <Title c={c} path="hero.title" />
          <Bi c={c} path="hero.intro" label="Texte" long />
          <Bi c={c} path="hero.cta" label="Bouton principal (vers la boutique)" />
          <Bi c={c} path="hero.advice" label="Second bouton (vers le contact)" />
        </Section>

        <Section title="Présentation" description="« Votre santé. Dans le détail. » avec les trois produits.">
          <Bi c={c} path="showcase.eyebrow" label="Petit titre" />
          <Title c={c} path="showcase.title" />
          <Bi c={c} path="showcase.text" label="Texte" long />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Points (français)</p>
              <RepeatList name="fr:showcase.points" fields={[{ key: "", label: "" }]} initial={fr.showcase.points.map((p) => ({ "": p }))} addLabel="Ajouter un point" max={8} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Points (arabe)</p>
              <RepeatList name="ar:showcase.points" fields={[{ key: "", label: "" }]} initial={ar.showcase.points.map((p) => ({ "": p }))} dir="rtl" addLabel="Ajouter un point" max={8} />
            </div>
          </div>
          <Bi c={c} path="showcase.cta" label="Bouton" />
        </Section>

        <Section title="Marques et sélection" description="Les logos des marques et les produits mis en avant.">
          <Title c={c} path="selection.title" />
          <Bi c={c} path="selection.text" label="Texte" long />
          <Link2 c={c} path="selection.link" />
          <Bi c={c} path="selection.note" label="Note sous le carrousel" />
        </Section>

        <Section title="Bandeau photo" description="La grande image « Le soin au quotidien ».">
          <Title c={c} path="editorial.title" />
          <Bi c={c} path="editorial.cta" label="Bouton" />
        </Section>

        <Section title="Carrousel : matériel médical">
          <CollectionSelect c={c} path="homeCare.collection" collections={collections} />
          <Title c={c} path="homeCare.title" />
          <Bi c={c} path="homeCare.text" label="Texte" long />
          <Link2 c={c} path="homeCare.link" />
        </Section>

        <Section title="Orthopédie et mobilité" description="La carte photo et son carrousel.">
          <CollectionSelect c={c} path="atelier.collection" collections={collections} />
          <Title c={c} path="atelier.title" />
          <Bi c={c} path="atelier.text" label="Texte" long />
          <Bi c={c} path="atelier.eyebrow" label="Carte photo : petit titre" />
          <Title c={c} path="atelier.storyTitle" label="Carte photo : titre (ligne 1 / ligne 2)" />
          <Link2 c={c} path="atelier.storyLink" label="Carte photo : lien" />
          <Link2 c={c} path="atelier.link" label="Lien sous le carrousel" />
        </Section>

        {fr.devices.map((d, i) => (
          <Section key={i} title={`Carrousel ${i + 2} : ${d.title[0].replace(/\.$/, "")}`}>
            <CollectionSelect c={c} path={`devices.${i}.collection`} collections={collections} />
            <Title c={c} path={`devices.${i}.title`} />
            <Bi c={c} path={`devices.${i}.text`} label="Texte" long />
            <Link2 c={c} path={`devices.${i}.link`} />
          </Section>
        ))}

        <Section title="Pourquoi choisir Pharmacie Para" description="Les trois arguments.">
          <Title c={c} path="engagements.title" />
          {fr.engagements.items.map((_, i) => (
            <div key={i} className="space-y-2 border-t pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Argument {i + 1}</p>
              <Bi c={c} path={`engagements.items.${i}.title`} label="Titre" />
              <Bi c={c} path={`engagements.items.${i}.text`} label="Texte" long />
              <Shared c={c} path={`engagements.items.${i}.href`} label="Lien" />
            </div>
          ))}
        </Section>

        <Section title="Livraison" description="La carte du Maroc et les chiffres clés.">
          <Title c={c} path="delivery.title" />
          <Bi c={c} path="delivery.text" label="Texte" long />
          <Link2 c={c} path="delivery.link" />
          {fr.delivery.facts.map((_, i) => (
            <div key={i} className="grid gap-3 border-t pt-4 md:grid-cols-2">
              <Bi c={c} path={`delivery.facts.${i}.0`} label={`Chiffre clé ${i + 1}`} />
              <Bi c={c} path={`delivery.facts.${i}.1`} label="Légende" />
            </div>
          ))}
        </Section>

        <Section title="Questions fréquentes" description="La FAQ en bas de la page d'accueil. {phone} et {email} sont remplacés par vos coordonnées.">
          <Bi c={c} path="faq.eyebrow" label="Petit titre" />
          <Bi c={c} path="faq.title" label="Titre" />
          <Bi c={c} path="faq.cta" label="Bouton" />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Questions (français)</p>
              <RepeatList
                name="fr:faq.items"
                fields={[{ key: "q", label: "Question" }, { key: "a", label: "Réponse", textarea: true }]}
                initial={fr.faq.items}
                addLabel="Ajouter une question"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Questions (arabe)</p>
              <RepeatList
                name="ar:faq.items"
                fields={[{ key: "q", label: "السؤال" }, { key: "a", label: "الجواب", textarea: true }]}
                initial={ar.faq.items}
                dir="rtl"
                addLabel="Ajouter une question"
              />
            </div>
          </div>
        </Section>

        <div className="sticky bottom-0 z-10 -mx-1 flex items-center gap-3 border-t bg-neutral-50/95 px-1 py-3 backdrop-blur">
          <SubmitButton>Enregistrer la page d&apos;accueil</SubmitButton>
          <span className="text-sm text-slate-500">Les changements sont visibles immédiatement sur le site.</span>
        </div>
      </ActionForm>

      {edited && (
        <ActionForm action={resetHome} className="mt-8 border-t pt-6">
          <p className="mb-2 text-sm text-slate-500">Annuler toutes vos modifications et revenir aux textes d&apos;origine.</p>
          <SubmitButton className="btn-secondary" pendingText="…">Rétablir les textes d&apos;origine</SubmitButton>
        </ActionForm>
      )}
    </>
  );
}
