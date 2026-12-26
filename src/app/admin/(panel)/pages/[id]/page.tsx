import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseBlocks } from "@/lib/page-blocks";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { deletePage } from "../actions";
import { PageForm } from "../page-form";

export const metadata: Metadata = { title: "Modifier la page" };

export default async function EditPagePage({ params, searchParams }: PageProps<"/admin/pages/[id]">) {
  await requireAdmin("blog");
  const { id } = await params;
  const page = await db.page.findUnique({ where: { id } });
  if (!page) notFound();
  const saved = (await searchParams).saved === "1";
  return (
    <>
      <PageHeader
        back={{ href: "/admin/pages", label: "Pages" }}
        title={page.titleFr}
        actions={
          <>
            {page.status === "PUBLISHED" ? (
              <Link href={`/${page.slug}`} target="_blank" className="btn-secondary">Voir sur le site</Link>
            ) : (
              <>
                <Link href={`/${page.slug}?apercu=1`} target="_blank" className="btn-secondary">Aperçu ↗</Link>
                <Link href={`/ar/${page.slug}?apercu=1`} target="_blank" className="btn-secondary">Aperçu arabe ↗</Link>
              </>
            )}
            <ConfirmButton action={deletePage} hidden={{ id }} confirm="Supprimer définitivement cette page ?">
              Supprimer
            </ConfirmButton>
          </>
        }
      />
      {saved && (
        <div className="mb-4 rounded-lg border border-black bg-white px-4 py-3 text-sm">
          Page enregistrée.{page.status === "DRAFT" && " Elle est en brouillon : elle n'est pas encore visible sur le site."}
        </div>
      )}
      <PageForm
        page={{
          id: page.id,
          titleFr: page.titleFr,
          titleAr: page.titleAr,
          slug: page.slug,
          status: page.status,
          showInFooter: page.showInFooter,
          metaTitle: page.metaTitle,
          metaDescription: page.metaDescription,
          blocks: parseBlocks(page.blocks),
        }}
      />
    </>
  );
}
