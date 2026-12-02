import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section wrap text-center">
      <p className="text-[clamp(80px,14vw,180px)] font-black leading-none tracking-tighter">404</p>
      <p className="muted mt-4 text-lg">Page introuvable — الصفحة غير موجودة</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="button primary">Accueil ↗</Link>
        <Link href="/ar" className="button outline">الرئيسية</Link>
      </div>
    </section>
  );
}
