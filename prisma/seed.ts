import { createHash } from "node:crypto";
import { PrismaClient, type Espace } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();

type SupplierProduct = {
  slug: string;
  collection: string | null;
  brand: string | null;
  sku: string | null;
  nameFr: string;
  nameAr: string;
  shortDescFr: string;
  shortDescAr: string;
  descriptionFr: string;
  descriptionAr: string;
  images: string[];
};

const BRANDS: Record<string, string> = {
  beurer: "Beurer",
  spengler: "Spengler",
  omron: "Omron",
  garcia: "Garcia",
  coloplast: "Coloplast",
  thermofocus: "Thermofocus",
};

// Espace médecin + clinique (prisma/data/supplier-products-2.json). Runs once, like v1.
// "links" add products that are already on the site to another collection.
async function importSupplierProducts2() {
  const flag = "supplierImport:v2";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const data: { products: SupplierProduct[]; links: { slug: string; collection: string }[] } = JSON.parse(
    readFileSync(join(__dirname, "data", "supplier-products-2.json"), "utf8"),
  );
  // Doctors' tools move to the médecin espace (menu grouping only)
  await prisma.collection.updateMany({ where: { slug: { in: ["stethoscope", "otoscope"] } }, data: { espace: "MEDECIN" } });
  const created = await createSupplierProducts(data.products);
  const slugs = new Set((await prisma.collection.findMany({ select: { slug: true } })).map((c) => c.slug));
  for (const l of data.links) {
    if (!slugs.has(l.collection)) continue;
    const p = await prisma.product.findUnique({ where: { slug: l.slug }, select: { id: true } });
    if (p) await prisma.product.update({ where: { id: p.id }, data: { collections: { connect: [{ slug: l.collection }] } } });
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Supplier catalogue (médecin + clinique): ${created} products imported`);
}

// Supplier catalogue (prisma/data/supplier-products.json, images in public/catalogue).
// Runs once: a Setting flag is stored afterwards, so products deleted from the admin
// are never recreated. Existing slugs or references are skipped. Prices are "on request".
async function importSupplierProducts() {
  const flag = "supplierImport:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const items: SupplierProduct[] = JSON.parse(
    readFileSync(join(__dirname, "data", "supplier-products.json"), "utf8"),
  );
  const created = await createSupplierProducts(items);
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Supplier catalogue: ${created} products imported`);
}

// Partner brands shown on the home page (logos in public/brands).
// A logo is only set when the brand has none, so a logo changed in the admin is kept.
const PARTNER_BRANDS = [
  { slug: "beurer", name: "Beurer", logo: null },
  { slug: "omron", name: "Omron", logo: "/brands/omron.webp" },
  { slug: "spengler", name: "Spengler", logo: "/brands/spengler.webp" },
  { slug: "littmann", name: "Littmann", logo: "/brands/littmann.svg" },
  { slug: "kawe", name: "KaWe", logo: "/brands/kawe.webp" },
  { slug: "contec", name: "Contec", logo: "/brands/contec.webp" },
  { slug: "optimium", name: "Optimium", logo: null },
] as const;

async function partnerBrands() {
  for (const { slug, name, logo } of PARTNER_BRANDS) {
    const brand = await prisma.brand.upsert({ where: { slug }, update: {}, create: { slug, name, featured: true, logo } });
    if (logo && !brand.logo) await prisma.brand.update({ where: { id: brand.id }, data: { logo } });
    // Products that name the brand but have no brand yet
    await prisma.product.updateMany({
      where: { brandId: null, nameFr: { contains: name } },
      data: { brandId: brand.id },
    });
  }
}

/** Creates the products as "price on request". Existing slugs or references are skipped. */
async function createSupplierProducts(items: SupplierProduct[]) {
  const brandIds: Record<string, string> = {};
  for (const [slug, name] of Object.entries(BRANDS)) {
    const b = await prisma.brand.upsert({ where: { slug }, update: {}, create: { name, slug } });
    brandIds[slug] = b.id;
  }
  const collections = new Set(
    (await prisma.collection.findMany({ select: { slug: true } })).map((c) => c.slug),
  );
  let created = 0;
  for (const it of items) {
    const taken = await prisma.product.findFirst({
      where: { OR: [{ slug: it.slug }, ...(it.sku ? [{ sku: it.sku }] : [])] },
      select: { id: true },
    });
    if (taken || collections.has(it.slug)) continue;
    await prisma.product.create({
      data: {
        slug: it.slug,
        sku: it.sku,
        nameFr: it.nameFr,
        nameAr: it.nameAr,
        shortDescFr: it.shortDescFr,
        shortDescAr: it.shortDescAr,
        descriptionFr: it.descriptionFr,
        descriptionAr: it.descriptionAr,
        price: 0,
        priceOnRequest: true,
        stock: 0,
        status: "PUBLISHED",
        brandId: it.brand ? brandIds[it.brand] : undefined,
        collections:
          it.collection && collections.has(it.collection)
            ? { connect: [{ slug: it.collection }] }
            : undefined,
        images: { create: it.images.map((url, sortOrder) => ({ url, sortOrder })) },
      },
    });
    created++;
  }
  return created;
}

// Long SEO texts at the bottom of each collection page (prisma/data/collection-content.json).
// Only fills a text that is empty, a placeholder, or the older starter text: never overwrites
// what was written in the admin. Runs once (Setting flag).
async function importCollectionContent() {
  const flag = "collectionContent:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const data: Record<string, { fr: string; ar: string }> = JSON.parse(
    readFileSync(join(__dirname, "data", "collection-content.json"), "utf8"),
  );
  // The starter text = the new one without its price section
  const starter = (t: string) => t.replace(/\n\n## (Prix|سعر)[^\n]*\n\n[^\n]*/, "");
  const replaceable = (cur: string | null, next: string) =>
    !cur || cur.trim().length < 30 || cur.trim() === starter(next);
  let updated = 0;
  for (const [slug, text] of Object.entries(data)) {
    const c = await prisma.collection.findUnique({ where: { slug }, select: { id: true, contentFr: true, contentAr: true } });
    if (!c) continue;
    const patch: { contentFr?: string; contentAr?: string } = {};
    if (replaceable(c.contentFr, text.fr)) patch.contentFr = text.fr;
    if (replaceable(c.contentAr, text.ar)) patch.contentAr = text.ar;
    if (Object.keys(patch).length) {
      await prisma.collection.update({ where: { id: c.id }, data: patch });
      updated++;
    }
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Collection texts: ${updated} collections updated`);
}

// Example FAQ page built with the page builder (Admin > Pages). Created once, only if
// no page uses the "faq" address; it can then be edited or deleted freely.
async function createFaqPage() {
  const flag = "faqPage:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const page = JSON.parse(readFileSync(join(__dirname, "data", "faq-page.json"), "utf8"));
  if (!(await prisma.page.findUnique({ where: { slug: page.slug } }))) {
    await prisma.page.create({ data: { ...page, status: "PUBLISHED", showInFooter: true } });
    console.log("FAQ page created: /faq");
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
}

// Blog articles written for the site (prisma/data/blog-articles.json), saved as DRAFTS so they
// can be read and published from Admin > Blog. Runs once (Setting flag); an article whose
// address is already used is skipped, so nothing written in the admin is overwritten.
async function importBlogArticles() {
  const flag = "blogArticles:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  type Article = {
    slug: string; titleFr: string; titleAr: string; excerptFr: string; excerptAr: string;
    contentFr: string; contentAr: string; coverImage: string; metaTitle: string; metaDescription: string;
    category: string; products: string[]; blocks: unknown[];
  };
  const articles: Article[] = JSON.parse(readFileSync(join(__dirname, "data", "blog-articles.json"), "utf8"));
  let created = 0;
  for (const { category, products, blocks, ...a } of articles) {
    if (await prisma.blogPost.findUnique({ where: { slug: a.slug } })) continue;
    const cat = await prisma.blogCategory.findUnique({ where: { slug: category } });
    const found = await prisma.product.findMany({ where: { slug: { in: products } }, select: { id: true, slug: true } });
    const ordered = products.flatMap((s) => found.filter((p) => p.slug === s).map((p) => ({ id: p.id })));
    await prisma.blogPost.create({
      data: {
        ...a,
        blocks: blocks as object[],
        status: "DRAFT",
        categoryId: cat?.id ?? null,
        products: { connect: ordered },
      },
    });
    created++;
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Blog articles: ${created} drafts created`);
}

/**
 * v2 of the 4 articles (longer, with links to other articles and shop sections).
 * Only replaces the text of an article that nobody has changed in the admin since v1
 * (checked with a fingerprint of the v1 text); edited articles are left as they are.
 */
async function updateBlogArticlesV2() {
  const flag = "blogArticles:v2";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const v1: Record<string, string> = {
    "choisir-aide-a-la-marche-canne-deambulateur-rollator": "56d1155997f4995c",
    "tensiometre-electronique-ou-manuel-bien-mesurer-sa-tension": "1e8ef6fb5f076019",
    "lit-medical-a-domicile-choisir-et-prevenir-les-escarres": "de9028d97e162393",
    "nebuliseur-et-concentrateur-d-oxygene-a-domicile-guide": "bc4b5b00f72b0c55",
  };
  const norm = (t: string) => t.replace(/\r\n/g, "\n").trim();
  const fingerprint = (fr: string, ar: string) => createHash("sha256").update(norm(fr) + norm(ar)).digest("hex").slice(0, 16);
  type Article = { slug: string; contentFr: string; contentAr: string; products: string[] };
  const articles: Article[] = JSON.parse(readFileSync(join(__dirname, "data", "blog-articles.json"), "utf8"));
  let updated = 0;
  let kept = 0;
  for (const a of articles) {
    const post = await prisma.blogPost.findUnique({ where: { slug: a.slug }, select: { id: true, contentFr: true, contentAr: true } });
    if (!post || !v1[a.slug]) continue;
    if (fingerprint(post.contentFr, post.contentAr) !== v1[a.slug]) {
      kept++;
      continue;
    }
    const found = await prisma.product.findMany({ where: { slug: { in: a.products } }, select: { id: true, slug: true } });
    const ordered = a.products.flatMap((s) => found.filter((p) => p.slug === s).map((p) => ({ id: p.id })));
    await prisma.blogPost.update({
      where: { id: post.id },
      data: { contentFr: a.contentFr, contentAr: a.contentAr, products: { set: ordered } },
    });
    updated++;
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Blog articles v2: ${updated} updated, ${kept} left as edited in the admin`);
}

/**
 * Blog articles v3: general information only (no medical figures or care instructions); the
 * "Consultez votre médecin" notice is shown by the article page itself. An article is replaced
 * only if its text is still the v2 text (an article edited in the admin is left as it is).
 */
async function updateBlogArticlesV3() {
  const flag = "blogArticles:v3";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const v2: Record<string, string> = {
    "choisir-aide-a-la-marche-canne-deambulateur-rollator": "4412d30f0e6a7ef1",
    "tensiometre-electronique-ou-manuel-bien-mesurer-sa-tension": "92a1c4a781c75423",
    "lit-medical-a-domicile-choisir-et-prevenir-les-escarres": "e80a1fa2129f9de9",
    "nebuliseur-et-concentrateur-d-oxygene-a-domicile-guide": "805c72640ee176d4"
  };
  const norm = (t: string) => t.replace(/\r\n/g, "\n").trim();
  const fingerprint = (fr: string, ar: string) => createHash("sha256").update(norm(fr) + norm(ar)).digest("hex").slice(0, 16);
  type Article = {
    slug: string; titleFr: string; titleAr: string; excerptFr: string; excerptAr: string;
    contentFr: string; contentAr: string; metaTitle: string; metaDescription: string; blocks: unknown[];
  };
  const articles: Article[] = JSON.parse(readFileSync(join(__dirname, "data", "blog-articles.json"), "utf8"));
  let updated = 0;
  let kept = 0;
  for (const a of articles) {
    const post = await prisma.blogPost.findUnique({ where: { slug: a.slug }, select: { id: true, contentFr: true, contentAr: true } });
    if (!post || !v2[a.slug]) continue;
    if (fingerprint(post.contentFr, post.contentAr) !== v2[a.slug]) {
      kept++;
      continue;
    }
    await prisma.blogPost.update({
      where: { id: post.id },
      data: {
        titleFr: a.titleFr, titleAr: a.titleAr, excerptFr: a.excerptFr, excerptAr: a.excerptAr,
        contentFr: a.contentFr, contentAr: a.contentAr, metaTitle: a.metaTitle, metaDescription: a.metaDescription,
        blocks: a.blocks as object[],
      },
    });
    updated++;
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
  console.log(`Blog articles v3: ${updated} updated, ${kept} left as edited in the admin`);
}

/** B2B landing page "Équiper mon cabinet au Maroc", created once as a draft (published from Admin > Pages). */
async function importCabinetPage() {
  const flag = "page:equiper-mon-cabinet:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const page = JSON.parse(readFileSync(join(__dirname, "data", "page-equiper-cabinet.json"), "utf8"));
  if (await prisma.page.findUnique({ where: { slug: page.slug } })) {
    console.log("Page /equiper-mon-cabinet already exists: left as it is");
  } else {
    await prisma.page.create({
      data: {
        slug: page.slug,
        titleFr: page.titleFr,
        titleAr: page.titleAr,
        metaTitle: page.metaTitle,
        metaDescription: page.metaDescription,
        blocks: page.blocks,
        status: "DRAFT",
      },
    });
    console.log("Page /equiper-mon-cabinet created as a draft");
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
}

/** v2 of the cabinet page: text sections become image + text. Only if the page still has the v1 content. */
async function updateCabinetPageV2() {
  const flag = "page:equiper-mon-cabinet:v2";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const canon = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(canon)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])]))
        : v;
  const fingerprint = (blocks: unknown) => createHash("sha256").update(JSON.stringify(canon(blocks))).digest("hex").slice(0, 16);
  const current = await prisma.page.findUnique({ where: { slug: "equiper-mon-cabinet" } });
  if (current && fingerprint(current.blocks) === "39d509b1e5ef5f1f") {
    const page = JSON.parse(readFileSync(join(__dirname, "data", "page-equiper-cabinet.json"), "utf8"));
    await prisma.page.update({ where: { id: current.id }, data: { blocks: page.blocks } });
    console.log("Page /equiper-mon-cabinet updated (v2 layout)");
  } else if (current) {
    console.log("Page /equiper-mon-cabinet edited in the admin: left as it is");
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
}

/** "Matériel médical Maroc" landing page (published) and one page per city (drafts, published from the admin). */
async function importMaterielMedicalPages() {
  const flag = "pages:materiel-medical:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  type SeedPage = { slug: string; titleFr: string; titleAr: string; metaTitle: string; metaDescription: string; status: "DRAFT" | "PUBLISHED"; blocks: object[] };
  const pages: SeedPage[] = JSON.parse(readFileSync(join(__dirname, "data", "pages-materiel-medical.json"), "utf8"));
  let created = 0;
  for (const page of pages) {
    if (await prisma.page.findUnique({ where: { slug: page.slug } })) {
      console.log(`Page /${page.slug} already exists: left as it is`);
      continue;
    }
    await prisma.page.create({
      data: {
        slug: page.slug,
        titleFr: page.titleFr,
        titleAr: page.titleAr,
        metaTitle: page.metaTitle,
        metaDescription: page.metaDescription,
        blocks: page.blocks,
        status: page.status,
        showInFooter: page.status === "PUBLISHED",
      },
    });
    created++;
  }
  console.log(`Pages matériel médical: ${created} created (city pages as drafts)`);
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
}

/** Prices of 4 products, checked as the exact same model in Moroccan shops (30/12/2026).
 *  Only products still "Prix à confirmer" (or the untouched demo OMRON price) are changed;
 *  the status is never changed. Prices can be edited later in the admin. */
async function setMatchedPricesV1() {
  const flag = "prices:matched:v1";
  if (await prisma.setting.findUnique({ where: { key: flag } })) return;
  const prices: [string, number][] = [
    ["tensiometre-brassard-omron-m3-comfort", 850],
    ["oxymetre-de-pouls-beurer-po-30", 330],
    ["thermometre-multifonction-beurer-ft-65", 380],
    ["tensiometre-spengler-lian-nano-adulte", 700],
  ];
  for (const [slug, price] of prices) {
    const p = await prisma.product.findUnique({ where: { slug }, select: { id: true, price: true, priceOnRequest: true } });
    if (!p) {
      console.log(`Price ${slug}: product not found, skipped`);
      continue;
    }
    const demo = slug === "tensiometre-brassard-omron-m3-comfort" && Number(p.price) === 899;
    if (!p.priceOnRequest && !demo) {
      console.log(`Price ${slug}: already priced in the admin, left as it is`);
      continue;
    }
    await prisma.product.update({ where: { id: p.id }, data: { price, salePrice: null, priceOnRequest: false } });
    console.log(`Price ${slug}: ${price} MAD`);
  }
  await prisma.setting.create({ data: { key: flag, value: new Date().toISOString() } });
}

async function main() {
  // Admin account. Without SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD, "admin" / "admin" is created,
  // but only while the site has no admin account at all (it never overwrites an existing one).
  // Change this password from the back-office (Utilisateurs) before going public.
  const email = (process.env.SEED_ADMIN_EMAIL || "admin").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "admin";
  const custom = Boolean(process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD);

  if (custom || (await prisma.adminUser.count()) === 0) {
    await prisma.adminUser.upsert({
      where: { email },
      update: {},
      create: {
        name: "Administrateur",
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: "SUPER_ADMIN",
      },
    });
  }
  console.log(`Admin account: ${email}`);

  // Starter collections (edit or delete them from the admin panel).
  // Slugs match the old site's /product-category/{slug} so the redirects below keep the SEO.
  const collections: { slug: string; icon: string; espace?: Espace; nameFr: string; nameAr: string; descriptionFr: string | null; descriptionAr: string | null }[] = [
    { slug: "appareil-tension", icon: "tension", nameFr: "Tensiomètres", nameAr: "أجهزة قياس الضغط", descriptionFr: "Au bras, au poignet ou manuels", descriptionAr: "على الذراع أو المعصم أو يدوية" },
    { slug: "stethoscope", icon: "stethoscope", nameFr: "Stéthoscopes", nameAr: "السماعات الطبية", descriptionFr: "Littmann, Spengler et Pinard", descriptionAr: "Littmann وSpengler وPinard" },
    { slug: "pesage", icon: "scale", nameFr: "Pesage", nameAr: "الموازين", descriptionFr: "Pèse-personnes et pèse-bébé", descriptionAr: "موازين الأشخاص وموازين الرضع" },
    { slug: "chaise-roulante", icon: "wheelchair", nameFr: "Fauteuils roulants", nameAr: "الكراسي المتحركة", descriptionFr: "Manuels, pliables et électriques", descriptionAr: "يدوية، قابلة للطي وكهربائية" },
    { slug: "matelas-anti-escarre", icon: "bed", nameFr: "Matelas anti-escarres", nameAr: "المراتب المضادة لقرح الفراش", descriptionFr: "Matelas, lits médicaux et protections", descriptionAr: "مراتب، أسرّة طبية وواقيات" },
    { slug: "ceinture-lombaire", icon: "spine", nameFr: "Ceintures lombaires", nameAr: "أحزمة أسفل الظهر", descriptionFr: "Maintien et soutien du dos", descriptionAr: "تثبيت ودعم الظهر" },
    { slug: "attelle-de-zimmer", icon: "knee", nameFr: "Attelles et genouillères", nameAr: "الجبائر ودعامات الركبة", descriptionFr: "Genou, cheville et pied", descriptionAr: "الركبة والكاحل والقدم" },
    { slug: "sabot-medical", icon: "shoe", nameFr: "Sabots médicaux", nameAr: "الأحذية الطبية", descriptionFr: "Sabots et chaussures de confort", descriptionAr: "أحذية طبية وأحذية مريحة" },
    { slug: "otoscope", icon: "ear", nameFr: "Otoscopes", nameAr: "مناظير الأذن", descriptionFr: "Fibre optique et vidéo", descriptionAr: "بالألياف البصرية وبالفيديو" },
    { slug: "coussin-d-allaitement", icon: "baby", nameFr: "Coussins d'allaitement", nameAr: "وسائد الرضاعة", descriptionFr: null, descriptionAr: null },
    { slug: "oreiller-medical", icon: "pillow", nameFr: "Oreillers médicaux", nameAr: "الوسائد الطبية", descriptionFr: null, descriptionAr: null },
    { slug: "aide-a-la-marche", icon: "cane", nameFr: "Aide à la marche", nameAr: "مساعدات المشي", descriptionFr: "Cannes, béquilles, déambulateurs et rollators", descriptionAr: "عصي وعكازات ومشايات" },
    { slug: "lit-medical", icon: "bed", nameFr: "Lits médicaux", nameAr: "الأسرّة الطبية", descriptionFr: "Lits électriques, mécaniques et accessoires", descriptionAr: "أسرّة كهربائية ويدوية وملحقاتها" },
    { slug: "respiratoire", icon: "lungs", nameFr: "Respiratoire", nameAr: "الجهاز التنفسي", descriptionFr: "Oxygène, nébuliseurs et réanimation", descriptionAr: "الأكسجين وأجهزة البخار والإنعاش" },
    { slug: "diagnostic", icon: "thermometer", nameFr: "Diagnostic", nameAr: "التشخيص", descriptionFr: "Thermomètres, oxymètres et éclairage médical", descriptionAr: "موازين الحرارة ومقاييس الأكسجين والإضاءة الطبية" },
    { slug: "consommables", icon: "bandage", nameFr: "Consommables", nameAr: "المستهلكات الطبية", descriptionFr: "Gants, bandes, compresses et pansements", descriptionAr: "قفازات وأشرطة وكمادات وضمادات" },
    { slug: "hygiene-confort", icon: "drop", nameFr: "Hygiène et confort", nameAr: "النظافة والراحة", descriptionFr: "Chaises garde-robe, bassins et bouillottes", descriptionAr: "كراسي المرحاض والنونيات وقرب الماء الساخن" },
    // Espace médecin
    { slug: "instruments-chirurgicaux", icon: "scissors", espace: "MEDECIN", nameFr: "Instruments chirurgicaux", nameAr: "الأدوات الجراحية", descriptionFr: "Ciseaux, pinces, manches de bistouri et stérilisation", descriptionAr: "مقصات وملاقط ومقابض المشرط والتعقيم" },
    { slug: "consommables-medicaux", icon: "syringe", espace: "MEDECIN", nameFr: "Consommables médicaux", nameAr: "المستهلكات الطبية والجراحية", descriptionFr: "Sondes, lames, lancettes, spéculums et masques", descriptionAr: "أنابيب وشفرات وإبر ومناظير وكمامات" },
    { slug: "diagnostic-medical", icon: "heart", espace: "MEDECIN", nameFr: "Matériel de diagnostic", nameAr: "معدات التشخيص", descriptionFr: "Dermatoscopes, laryngoscopes, marteaux et accessoires ECG", descriptionAr: "مناظير الجلد والحنجرة والمطارق وملحقات تخطيط القلب" },
    { slug: "kinesitherapie", icon: "dumbbell", espace: "MEDECIN", nameFr: "Kinésithérapie", nameAr: "الترويض الطبي", descriptionFr: "Tables de massage et rééducation", descriptionAr: "طاولات التدليك وإعادة التأهيل" },
    // Espace clinique
    { slug: "bloc-operatoire", icon: "scalpel", espace: "CLINIQUE", nameFr: "Bloc opératoire", nameAr: "غرفة العمليات", descriptionFr: "Tables d'opération, aspirateurs et défibrillateurs", descriptionAr: "طاولات العمليات وأجهزة الشفط ومزيلات الرجفان" },
    { slug: "monitoring-diagnostic", icon: "monitor", espace: "CLINIQUE", nameFr: "Monitoring et ECG", nameAr: "المراقبة وتخطيط القلب", descriptionFr: "Moniteurs, électrocardiographes, holters et échographes", descriptionAr: "أجهزة المراقبة وتخطيط القلب والهولتر والإيكوغرافيا" },
    { slug: "mobilier-medical", icon: "trolley", espace: "CLINIQUE", nameFr: "Mobilier médical", nameAr: "الأثاث الطبي", descriptionFr: "Divans, guéridons, tabourets, paravents et escabeaux", descriptionAr: "أسرّة الفحص والطاولات المتنقلة والكراسي والستائر والدرج" },
    { slug: "lits-hospitaliers", icon: "bed", espace: "CLINIQUE", nameFr: "Lits hospitaliers", nameAr: "أسرّة المستشفيات", descriptionFr: "Lits électriques et mécaniques", descriptionAr: "أسرّة كهربائية ويدوية" },
    { slug: "potence-serum", icon: "drip", espace: "CLINIQUE", nameFr: "Potences à sérum", nameAr: "أعمدة المصل", descriptionFr: "Potences, tiges et paniers porte-sérum", descriptionAr: "أعمدة وقضبان وسلال حمل المصل" },
    { slug: "berceau-medical", icon: "baby", espace: "CLINIQUE", nameFr: "Berceaux médicaux", nameAr: "المهود الطبية", descriptionFr: "Berceaux pour nouveau-nés", descriptionAr: "مهود للمواليد الجدد" },
  ];
  for (const [i, c] of collections.entries()) {
    await prisma.collection.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, sortOrder: i },
    });
    // Collections created before icons existed get their icon (never overrides a choice)
    await prisma.collection.updateMany({ where: { slug: c.slug, icon: null }, data: { icon: c.icon } });
  }

  // Long text at the bottom of the Tensiomètres page (only if still empty)
  await prisma.collection.updateMany({
    where: { slug: "appareil-tension", contentFr: null },
    data: {
      contentFr: `## Bien choisir son tensiomètre

Pour la maison, un tensiomètre électronique au bras est le plus simple à utiliser : il suffit d'enfiler le brassard et d'appuyer sur un bouton. Le modèle au poignet, plus compact, se glisse facilement dans un sac. Pour les cabinets médicaux, les tensiomètres manuels Spengler, le modèle mural à cadran et le holter tensionnel répondent à un usage professionnel.

## La taille du brassard

Vérifiez que la taille du brassard correspond à votre tour de bras : un brassard trop petit ou trop grand fausse la mesure. Le tour de bras se mesure au milieu du bras, entre l'épaule et le coude.

## Bien prendre sa tension

- Restez assis au calme 5 minutes avant la mesure
- Posez le bras sur une table, à hauteur du cœur
- Ne parlez pas et ne bougez pas pendant la mesure
- Mesurez à la même heure chaque jour et notez les résultats

Une question sur un modèle ? [Contactez-nous](/contact), nous vous aidons à choisir.`,
      contentAr: `## كيف تختار جهاز قياس الضغط

في المنزل، جهاز القياس الإلكتروني على الذراع هو الأسهل استعمالًا: يكفي وضع الكُم والضغط على زر. أما جهاز المعصم فهو أصغر حجمًا ويسهل حمله. وللعيادات الطبية، تناسب أجهزة Spengler اليدوية والنموذج الحائطي وجهاز هولتر الاستعمال المهني.

## مقاس الكُم

تأكد من أن مقاس الكُم يناسب محيط ذراعك: الكُم الصغير جدًا أو الكبير جدًا يعطي قياسًا غير دقيق. يُقاس محيط الذراع في وسطه، بين الكتف والمرفق.

## كيف تقيس ضغطك بشكل صحيح

- اجلس بهدوء 5 دقائق قبل القياس
- ضع ذراعك على طاولة في مستوى القلب
- لا تتكلم ولا تتحرك أثناء القياس
- قِس في نفس الوقت كل يوم ودوّن النتائج

سؤال عن نموذج؟ [اتصل بنا](/contact) وسنساعدك على الاختيار.`,
    },
  });

  // Sample product, so the catalogue is not empty (only when the shop has no product at all)
  if ((await prisma.product.count()) === 0) {
    const omron = await prisma.brand.upsert({
      where: { slug: "omron" },
      update: {},
      create: { name: "Omron", slug: "omron", featured: true },
    });
    await prisma.product.create({
      data: {
        slug: "tensiometre-brassard-omron-m3-comfort",
        nameFr: "Tensiomètre brassard OMRON M3 Comfort",
        nameAr: "جهاز قياس الضغط على الذراع OMRON M3 Comfort",
        price: 899,
        stock: 10,
        status: "PUBLISHED",
        featured: true,
        isNew: true,
        shortDescFr: "Tensiomètre électronique au bras pour un suivi simple et fiable de la tension à la maison.",
        shortDescAr: "جهاز إلكتروني لقياس الضغط على الذراع لمتابعة بسيطة وموثوقة للضغط في المنزل.",
        descriptionFr: `Le tensiomètre au bras OMRON M3 Comfort mesure la tension artérielle et le pouls en appuyant sur un seul bouton. Son brassard se met en place facilement et ses grands chiffres se lisent sans effort.

## Pour qui ?
- Les personnes qui suivent leur tension à la maison
- Les aidants qui accompagnent un proche

Avant de commander, vérifiez que la taille du brassard correspond à votre tour de bras.`,
        descriptionAr: `يقيس جهاز OMRON M3 Comfort على الذراع ضغط الدم والنبض بضغطة زر واحدة. يوضع الكُم بسهولة وتُقرأ الأرقام الكبيرة دون عناء.

## لمن؟
- للأشخاص الذين يتابعون ضغطهم في المنزل
- للمرافقين الذين يعتنون بأحد أقاربهم

قبل الطلب، تأكد من أن مقاس الكُم يناسب محيط ذراعك.`,
        howToUseFr: "Asseyez-vous au calme 5 minutes, posez le bras sur une table à hauteur du cœur, placez le brassard 2 cm au-dessus du pli du coude et appuyez sur le bouton. Ne parlez pas pendant la mesure.",
        howToUseAr: "اجلس بهدوء 5 دقائق، ضع ذراعك على طاولة في مستوى القلب، ثبّت الكُم على بعد 2 سم فوق ثنية المرفق واضغط على الزر. لا تتكلم أثناء القياس.",
        brandId: omron.id,
        collections: { connect: [{ slug: "appareil-tension" }] },
        images: { create: [{ url: "/demo/tensiometre.svg", sortOrder: 0 }] },
      },
    });
    console.log("Sample product created: /tensiometre-brassard-omron-m3-comfort");
  }

  await importSupplierProducts();
  await importSupplierProducts2();
  await partnerBrands();
  await importCollectionContent();
  await createFaqPage();

  // Old WordPress addresses -> new ones (301). "*" keeps the end of the address.
  const redirects = [
    { fromPath: "/product-category/*", toPath: "/*" },
    { fromPath: "/product/*", toPath: "/*" },
    { fromPath: "/shop", toPath: "/catalogue" },
    { fromPath: "/boutique", toPath: "/catalogue" },
    { fromPath: "/cart", toPath: "/panier" },
    { fromPath: "/my-account", toPath: "/" },
  ];
  for (const r of redirects) {
    await prisma.redirect.upsert({
      where: { fromPath: r.fromPath },
      update: {},
      create: { ...r, permanent: true, note: "Ancien site (WordPress)" },
    });
  }

  const blogCategories = [
    { slug: "conseils-beaute", nameFr: "Conseils beauté", nameAr: "نصائح الجمال" },
    { slug: "sante", nameFr: "Santé", nameAr: "الصحة" },
  ];
  for (const c of blogCategories) {
    await prisma.blogCategory.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  await importBlogArticles();
  await updateBlogArticlesV2();
  await updateBlogArticlesV3();
  await importCabinetPage();
  await updateCabinetPageV2();
  await importMaterielMedicalPages();
  await setMatchedPricesV1();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
