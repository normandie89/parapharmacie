import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin1234";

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
  console.log(`Admin account: ${email}`);

  // Starter collections (edit or delete them from the admin panel)
  const collections = [
    { slug: "visage", nameFr: "Visage", nameAr: "الوجه" },
    { slug: "corps", nameFr: "Corps", nameAr: "الجسم" },
    { slug: "cheveux", nameFr: "Cheveux", nameAr: "الشعر" },
    { slug: "solaires", nameFr: "Solaires", nameAr: "واقيات الشمس" },
    { slug: "bebe-maman", nameFr: "Bébé & Maman", nameAr: "الأم والطفل" },
    { slug: "hygiene", nameFr: "Hygiène", nameAr: "النظافة" },
    { slug: "complements", nameFr: "Compléments alimentaires", nameAr: "المكملات الغذائية" },
  ];
  for (const [i, c] of collections.entries()) {
    await prisma.collection.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, sortOrder: i, showOnHome: i < 3 },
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
