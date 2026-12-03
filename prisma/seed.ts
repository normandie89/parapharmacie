import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin1234";
  const online = Boolean(process.env.VERCEL);

  if (online && !process.env.SEED_ADMIN_PASSWORD) {
    console.warn("SEED_ADMIN_PASSWORD is not set: no admin account created (set it in Vercel and redeploy).");
  } else await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: {
      name: "Administrateur",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "SUPER_ADMIN",
    },
  });
  console.log(`Admin account: ${email}`);

  // Starter collections (edit or delete them from the admin panel).
  // Slugs match the old site's /product-category/{slug} so the redirects below keep the SEO.
  const collections = [
    { slug: "appareil-tension", nameFr: "Tensiomètres", nameAr: "أجهزة قياس الضغط", descriptionFr: "Au bras, au poignet ou manuels", descriptionAr: "على الذراع أو المعصم أو يدوية" },
    { slug: "stethoscope", nameFr: "Stéthoscopes", nameAr: "السماعات الطبية", descriptionFr: "Littmann, Spengler et Pinard", descriptionAr: "Littmann وSpengler وPinard" },
    { slug: "pesage", nameFr: "Pesage", nameAr: "الموازين", descriptionFr: "Pèse-personnes et pèse-bébé", descriptionAr: "موازين الأشخاص وموازين الرضع" },
    { slug: "chaise-roulante", nameFr: "Fauteuils roulants", nameAr: "الكراسي المتحركة", descriptionFr: "Manuels, pliables et électriques", descriptionAr: "يدوية، قابلة للطي وكهربائية" },
    { slug: "matelas-anti-escarre", nameFr: "Matelas anti-escarres", nameAr: "المراتب المضادة لقرح الفراش", descriptionFr: "Matelas, lits médicaux et protections", descriptionAr: "مراتب، أسرّة طبية وواقيات" },
    { slug: "ceinture-lombaire", nameFr: "Ceintures lombaires", nameAr: "أحزمة أسفل الظهر", descriptionFr: "Maintien et soutien du dos", descriptionAr: "تثبيت ودعم الظهر" },
    { slug: "attelle-de-zimmer", nameFr: "Attelles et genouillères", nameAr: "الجبائر ودعامات الركبة", descriptionFr: "Genou, cheville et pied", descriptionAr: "الركبة والكاحل والقدم" },
    { slug: "sabot-medical", nameFr: "Sabots médicaux", nameAr: "الأحذية الطبية", descriptionFr: "Sabots et chaussures de confort", descriptionAr: "أحذية طبية وأحذية مريحة" },
    { slug: "otoscope", nameFr: "Otoscopes", nameAr: "مناظير الأذن", descriptionFr: "Fibre optique et vidéo", descriptionAr: "بالألياف البصرية وبالفيديو" },
    { slug: "coussin-d-allaitement", nameFr: "Coussins d'allaitement", nameAr: "وسائد الرضاعة", descriptionFr: null, descriptionAr: null },
    { slug: "oreiller-medical", nameFr: "Oreillers médicaux", nameAr: "الوسائد الطبية", descriptionFr: null, descriptionAr: null },
  ];
  for (const [i, c] of collections.entries()) {
    await prisma.collection.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, sortOrder: i },
    });
  }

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
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
