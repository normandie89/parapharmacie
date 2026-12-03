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
| Custom page (page builder) | `/{page-slug}` | `/ar/{page-slug}` |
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
| Pages | Page builder: stack blocks (banner, text, image, image + text, cards, products, FAQ, call to action, contact form), FR/AR, footer link, SEO |
| Redirections 301 | Old URL → new URL (301 or 302), wildcards (`/product/*` → `/*`), bulk import, hit counter. Changing a product / collection / page slug creates the 301 automatically |
| SEO | Edit `robots.txt`; sitemap automatic (+ extra URLs) or fully custom XML |
| Utilisateurs | Admin accounts with roles: Super admin · Gestionnaire commandes · Éditeur contenu |

Orders: the customer only gives **name, phone, message**. Stock is reserved when the order is placed and
given back if the order is cancelled or returned. Prices are always recalculated on the server.

## Home page texts

The home page texts (FR + AR) live in `src/content/home.ts`. Links in texts are written `[text](/address)`.
Category tiles use the collections (Admin → Collections: name, short description, image, order).
Contact details (phone, WhatsApp, e-mail, address) are in `src/config/site.ts`.

## Migrating from the old WordPress site

The seed creates starter collections with the same slugs as the old `/product-category/{slug}` URLs, and these redirects:
`/product-category/*` → `/*`, `/product/*` → `/*`, `/shop` and `/boutique` → `/catalogue`.
So if products are recreated with their old slug, every old URL keeps working (301).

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

## Deploying on Vercel

1. Import the GitHub repository in Vercel (framework: Next.js, defaults are fine).
2. Storage tab: create a **Postgres** database (Neon) and a **Blob** store, and connect both to the project.
   They add `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` automatically.
3. Settings → Environment Variables: `AUTH_SECRET` (long random string), `SITE_URL` (e.g. `https://your-project.vercel.app`),
   optionally `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (without them, the first deploy creates `admin` / `admin`: change it in Utilisateurs).
4. Deploy. The `vercel-build` script applies the database migrations, creates the admin account and starter data, then builds.

Uploaded images go to Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set (Vercel has no permanent disk).
Vercel limits a request to 4.5 MB, so keep the images sent in one save under that total.

## Icônes et favicon (Figma)

Les sources sont dans le fichier Figma « Pharmacie Para — Icônes & favicon » :
https://www.figma.com/design/ZDb25lK9Ow5yjebikkdH5n

- Composants `icon/<clé>` (24×24, trait 1.6 px) → `src/lib/collection-icons.ts` (la clé est celle choisie dans Admin → Collections → Icône).
- Composant `favicon/C — arche de Marrakech (retenu)` (512×512) → `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`.
- Composant `logo/1 — arche + PARA (retenu)` → logo du header : `src/components/store/logo-mark.tsx` → `src/app/icon.svg`, `src/app/favicon.ico` (16/32/48) et `src/app/apple-icon.png` (180).
