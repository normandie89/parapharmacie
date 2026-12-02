# Parapharmacie — e-commerce + back-office

Online parapharmacy store for Morocco: French + Arabic (RTL), cash on delivery, with an admin panel.

**Stack:** Next.js 16 (App Router, Cache Components) · PostgreSQL · Prisma · Tailwind CSS 4

## Getting started

```bash
cp .env.example .env          # then fill DATABASE_URL, AUTH_SECRET, SITE_URL
npm install
npm run db:migrate            # create the tables
npm run db:seed               # first admin account + starter collections
npm run dev                   # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

Default admin (change it right away in **Utilisateurs**): the `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`
from `.env`, or `admin@example.com` / `admin1234` if not set.

## Public URLs

| Page | French | Arabic |
|---|---|---|
| Home | `/` | `/ar` |
| Collection | `/{collection-slug}` | `/ar/{collection-slug}` |
| Product | `/{product-slug}` | `/ar/{product-slug}` |
| All products | `/catalogue` | `/ar/catalogue` |
| Brands · Blog · Contact · Cart | `/marques` · `/blog` · `/contact` · `/panier` | `/ar/...` |
| SEO files | `/sitemap.xml` · `/robots.txt` | |

Products and collections share the root URL space, so a slug must be unique across both
(the admin checks this, and also blocks reserved words like `catalogue`, `blog`, `admin`…).

## Back-office (`/admin`)

| Section | What you can do |
|---|---|
| Tableau de bord | Orders to confirm, revenue of the month, unread messages, low stock |
| Commandes | List / filter / search, call or WhatsApp the customer, change status (history kept), internal notes, print |
| Formulaires | Contact-form messages and product requests |
| Produits | FR/AR content, prices (MAD) + promo price, stock, images, brand, collections, SEO |
| Collections | FR/AR name + description, banner, products, sub-collections, "show on home page" rail, SEO |
| Marques | Logo, description, featured |
| Articles / Catégories blog | FR/AR articles with cover, scheduling, recommended products |
| SEO | Edit `robots.txt`; sitemap automatic (+ extra URLs) or fully custom XML |
| Utilisateurs | Admin accounts with roles: Super admin · Gestionnaire commandes · Éditeur contenu |

Orders: the customer only gives **name, phone, message**. Stock is reserved when the order is placed and
given back if the order is cancelled or returned. Prices are always recalculated on the server.

## Where things are

```
prisma/schema.prisma          database schema
src/config/site.ts            phone, WhatsApp, email, address, ICE, hero/editorial images
src/i18n/dictionaries/        all French / Arabic texts of the website
src/app/[lang]/store.css      storefront design (colors and fonts are variables at the top)
src/app/[lang]/               storefront pages (internally /fr/... ; the proxy serves French at /)
src/app/admin/                back-office
src/lib/store.ts              cached storefront queries (refreshed instantly after an admin change)
src/lib/seo.ts                sitemap + robots.txt
src/proxy.ts                  URL scheme (FR at root, AR under /ar) + admin guard
```

## Images

- Uploaded images are stored on disk in `UPLOAD_DIR` (default `./uploads`) and served at `/uploads/...`.
  Host on a server with a persistent disk (VPS, Docker volume…), or replace `src/lib/storage.ts`
  with S3 / Cloudinary for serverless hosting.
- Design images (hero, editorial block): put the files in `public/assets/` and set their paths in
  `src/config/site.ts`.

## Production

```bash
npm run build
npm run db:deploy             # apply migrations on the production database
npm start
```
