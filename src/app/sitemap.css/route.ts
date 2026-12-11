// Presentation of /sitemap.xml when it is opened in a browser (linked from the XML with
// <?xml-stylesheet type="text/css"?>). Search engines ignore it and read the XML as before.
// CSS on XML works in every browser; XSLT no longer does in Chrome.

// Header artwork: logo + PARA + Pharmacie (same drawing as components/store/logo-mark.tsx)
const brand = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="52" viewBox="0 0 260 52">
<rect width="52" height="52" rx="12" fill="#1f9e8c"/>
<path d="M14.8 45.5V25.4A12 12 0 1 1 37.2 25.4V45.5Z" fill="#091e29"/>
<path d="M23.8 24h4.4v5.9h5.9v4.5h-5.9v5.9h-4.4v-5.9h-5.9v-4.5h5.9z" fill="#fff"/>
<text x="66" y="27" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="22" font-weight="800" fill="#fff" letter-spacing="1">PARA</text>
<text x="67" y="44" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="10" font-weight="600" fill="#7fd1c4" letter-spacing="3">PHARMACIE</text>
</svg>`;

const CSS = `@namespace xhtml url(http://www.w3.org/1999/xhtml);

:root {
  --ink: #091e29; --soft: #3d5361; --paper: #f6f4ef; --line: #e3ded4; --accent: #1f9e8c;
  --pad: max(16px, calc((100vw - 1100px) / 2)); /* vw: same value on the page and in the header band */
  display: block;
  background: var(--paper);
  color: var(--ink);
  font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  padding: 0 var(--pad) 56px;
  counter-reset: page;
  overflow-x: hidden;
}

/* Header band */
urlset::before {
  content: "Plan du site";
  display: block;
  margin: 0 calc(-1 * var(--pad)) 28px;
  padding: 112px var(--pad) 40px;
  background: var(--ink) url("data:image/svg+xml,${encodeURIComponent(brand)}") no-repeat;
  background-position: var(--pad) 36px;
  color: #fff;
  font-size: clamp(34px, 6vw, 56px);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.05;
}

/* One row per address */
url {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) 150px 110px;
  align-items: center;
  gap: 12px;
  background: #fff;
  border: 1px solid var(--line);
  border-top: 0;
  padding: 13px 18px;
  counter-increment: page;
}
url:first-of-type { border-top: 1px solid var(--line); border-radius: 18px 18px 0 0; }
url:last-of-type { border-radius: 0 0 18px 18px; }
url:only-of-type { border-radius: 18px; }
url:hover { background: #fbfaf7; }
url::before {
  content: counter(page);
  grid-column: 1; grid-row: 1;
  color: #9aa7ae;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

loc {
  grid-column: 2; grid-row: 1;
  font-weight: 600;
  overflow-wrap: anywhere;
}
lastmod {
  grid-column: 3; grid-row: 1;
  color: var(--soft);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
lastmod::before { content: "Modifié le "; color: #9aa7ae; }
priority {
  grid-column: 4; grid-row: 1;
  justify-self: end;
  background: #e2f3ef;
  color: #147566;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
priority::before { content: "Priorité "; font-weight: 500; }

/* Language versions are for search engines only */
xhtml|link { display: none; }

/* Total at the bottom */
urlset::after {
  content: counter(page) " adresses · français et arabe · mis à jour automatiquement";
  display: block;
  margin-top: 18px;
  color: var(--soft);
  font-size: 13px;
}

@media (max-width: 720px) {
  url { grid-template-columns: 32px minmax(0, 1fr); row-gap: 4px; padding: 12px 14px; }
  lastmod { grid-column: 2; grid-row: 2; }
  priority { grid-column: 2; grid-row: 3; justify-self: start; }
  urlset::before { padding-top: 100px; background-position: var(--pad) 28px; }
}
`;

export function GET() {
  return new Response(CSS, {
    headers: { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
