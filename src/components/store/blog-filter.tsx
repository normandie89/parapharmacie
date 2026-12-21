"use client";

import { useEffect, useRef, useState } from "react";

/** Topic buttons above the article grid: shows only the cards of the chosen category. */
export function BlogFilter({
  categories,
  allLabel,
  countLabel,
  total,
}: {
  categories: { slug: string; name: string; count: number }[];
  allLabel: string;
  countLabel: string; // "{n} articles"
  total: number;
}) {
  const [active, setActive] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const grid = ref.current?.parentElement?.querySelector(".blog-grid");
    grid?.querySelectorAll<HTMLElement>("[data-cat]").forEach((card) => {
      card.hidden = active !== "" && card.dataset.cat !== active;
    });
  }, [active]);
  const shown = active ? categories.find((c) => c.slug === active)?.count ?? 0 : total;
  return (
    <div ref={ref} className="blog-filter">
      <div className="blog-filter-pills" role="group">
        <button type="button" aria-pressed={active === ""} onClick={() => setActive("")}>
          {allLabel}
          <span>{total}</span>
        </button>
        {categories.map((c) => (
          <button key={c.slug} type="button" aria-pressed={active === c.slug} onClick={() => setActive(c.slug)}>
            {c.name}
            <span>{c.count}</span>
          </button>
        ))}
      </div>
      <p className="blog-filter-count" aria-live="polite">
        {countLabel.replace("{n}", String(shown))}
      </p>
    </div>
  );
}
