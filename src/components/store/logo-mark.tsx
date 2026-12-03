/** Logo symbol: Marrakech horseshoe arch with the pharmacy cross (same artwork as app/icon.svg, Figma "favicon/C"). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" rx="120" fill="#091e29" />
      <path d="M146 448V250A118 118 0 1 1 366 250V448Z" fill="#1f9e8c" />
      <path d="M234 236h44v58h58v44h-58v58h-44v-58h-58v-44h58z" fill="#fff" />
    </svg>
  );
}

/** Full logo (Figma "logo/1"): symbol + PARA + tagline. */
export function Logo({ locale }: { locale: string }) {
  return (
    <>
      <LogoMark className="mark" />
      <span className="name">
        <span className="word">PARA</span>
        <span className="tag">{locale === "ar" ? "صيدلية · مراكش" : "Pharmacie · Marrakech"}</span>
      </span>
    </>
  );
}
