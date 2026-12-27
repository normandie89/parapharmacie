import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { href } from "@/lib/routes";
import { getSiteSettings } from "@/lib/site-settings";
import { ContactForm } from "@/components/store/contact-form";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return { title: t.contact.title, description: t.contact.metaDescription, alternates: { canonical: href(locale, "/contact"), languages: { "fr-MA": "/contact", "ar-MA": "/ar/contact" } } };
}

export default async function ContactPage() {
  const { locale, t } = await getI18n();
  const site = await getSiteSettings();
  const hours = (locale === "ar" && site.hoursAr) || site.hoursFr;
  return (
    <section className="advice-studio section">
      <div className="wrap">
        <div>
          <h1 className="text-[clamp(48px,7vw,96px)] font-extrabold leading-[.95]">
            {t.home.adviceTitle[0]}
            <br />
            {t.home.adviceTitle[1]} <em className="text-[var(--accent)]">{t.home.adviceTitle[2]}</em>
          </h1>
          <p className="intro">{t.contact.text}</p>
          <div className="mt-10 grid gap-2 text-white/80">
            <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="text-2xl font-bold text-white" dir="ltr">{site.phone}</a>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            {hours && <p>{hours}</p>}
            <p>{site.address}</p>
          </div>
        </div>
        <div className="advice-studio-form">
          <p>{t.home.adviceForm}</p>
          <ContactForm locale={locale} t={t.contact} />
        </div>
      </div>
    </section>
  );
}
