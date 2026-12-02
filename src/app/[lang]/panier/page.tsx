import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { CartAndCheckout } from "@/components/store/checkout";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.cart.title, robots: { index: false } };
}

export default async function CartPage() {
  const { locale, t } = await getI18n();
  return (
    <section className="section wrap">
      <div className="section-heading">
        <h1 className="text-[clamp(38px,6vw,76px)] font-extrabold leading-[.98]">{t.cart.title}</h1>
      </div>
      <CartAndCheckout locale={locale} t={{ cart: t.cart, errors: t.errors, product: t.product }} />
    </section>
  );
}
