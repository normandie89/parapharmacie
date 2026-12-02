import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { buildAutoSitemap, defaultRobots, getSettings, siteUrl } from "@/lib/seo";
import { PageHeader } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { FormSection } from "@/components/admin/fields";
import { cn } from "@/lib/utils";
import { saveRobots, saveSitemap } from "./actions";

export const metadata: Metadata = { title: "SEO" };

export default async function SeoPage({ searchParams }: PageProps<"/admin/seo">) {
  await requireAdmin("seo");
  const { tab } = await searchParams;
  const active = tab === "sitemap" ? "sitemap" : "robots";
  const settings = await getSettings();
  const base = siteUrl();

  return (
    <>
      <PageHeader title="SEO" description="Modifiez directement le robots.txt et le sitemap de votre site." />
      <div className="mb-6 flex gap-1 border-b">
        {[
          { id: "robots", label: "robots.txt" },
          { id: "sitemap", label: "Sitemap" },
        ].map((t) => (
          <Link
            key={t.id}
            href={`/admin/seo?tab=${t.id}`}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium",
              active === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800",
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {active === "robots" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <ActionForm action={saveRobots} className="lg:col-span-2">
            <FormSection title="robots.txt" description={`Publié à l'adresse ${base}/robots.txt`}>
              <textarea
                name="robots"
                rows={18}
                spellCheck={false}
                defaultValue={settings.robots ?? defaultRobots()}
                className="input font-mono text-xs leading-relaxed"
                dir="ltr"
              />
              <div className="flex flex-wrap gap-2">
                <SubmitButton>Enregistrer</SubmitButton>
                <a href="/robots.txt" target="_blank" className="btn-secondary">Voir le fichier publié ↗</a>
              </div>
            </FormSection>
          </ActionForm>
          <div className="space-y-6">
            <FormSection title="Aide">
              <ul className="space-y-2 text-sm text-slate-600">
                <li><code className="rounded bg-slate-100 px-1">Disallow: /chemin</code> bloque une page pour Google.</li>
                <li><code className="rounded bg-slate-100 px-1">Allow: /</code> autorise tout le site.</li>
                <li>Gardez <code className="rounded bg-slate-100 px-1">Disallow: /admin</code> pour ne pas indexer le back-office.</li>
                <li>La ligne <code className="rounded bg-slate-100 px-1">Sitemap:</code> indique l&apos;adresse du sitemap.</li>
              </ul>
            </FormSection>
            <ActionForm action={saveRobots}>
              <input type="hidden" name="reset" value="1" />
              <SubmitButton className="btn-secondary w-full">Revenir au robots.txt par défaut</SubmitButton>
            </ActionForm>
          </div>
        </div>
      ) : (
        <SitemapTab settings={settings} base={base} />
      )}
    </>
  );
}

async function SitemapTab({ settings, base }: { settings: Awaited<ReturnType<typeof getSettings>>; base: string }) {
  const auto = await buildAutoSitemap();
  const urlCount = (auto.match(/<loc>/g) ?? []).length;
  return (
    <ActionForm action={saveSitemap}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title="Mode" description={`Publié à l'adresse ${base}/sitemap.xml`}>
            <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
              <input type="radio" name="mode" value="auto" defaultChecked={settings.sitemapMode === "auto"} className="mt-1 accent-brand-600" />
              <span>
                <span className="font-medium">Automatique (recommandé)</span>
                <span className="block text-slate-500">
                  Mis à jour tout seul à chaque ajout de produit, collection ou article — {urlCount} URL actuellement (FR + AR).
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
              <input type="radio" name="mode" value="custom" defaultChecked={settings.sitemapMode === "custom"} className="mt-1 accent-brand-600" />
              <span>
                <span className="font-medium">Personnalisé</span>
                <span className="block text-slate-500">Le XML ci-dessous remplace entièrement le sitemap automatique.</span>
              </span>
            </label>
          </FormSection>

          <FormSection title="URL supplémentaires (mode automatique)" description="Une URL complète par ligne. Elles sont ajoutées à la fin du sitemap automatique.">
            <textarea name="extra" rows={5} spellCheck={false} defaultValue={settings.sitemapExtra} placeholder={`${base}/page-speciale`} className="input font-mono text-xs" dir="ltr" />
          </FormSection>

          <FormSection title="Sitemap personnalisé (mode personnalisé)" description="Astuce : copiez l'aperçu automatique ci-contre puis modifiez-le.">
            <textarea name="custom" rows={16} spellCheck={false} defaultValue={settings.sitemapCustom} className="input font-mono text-xs" dir="ltr" />
          </FormSection>
        </div>

        <div className="space-y-6">
          <FormSection title="Enregistrer">
            <SubmitButton className="btn-primary w-full" />
            <a href="/sitemap.xml" target="_blank" className="btn-secondary w-full">Voir le sitemap publié ↗</a>
          </FormSection>
          <FormSection title="Aperçu du sitemap automatique">
            <pre className="max-h-[32rem] overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100" dir="ltr">{auto}</pre>
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
