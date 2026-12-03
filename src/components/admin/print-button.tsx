"use client";

import { Icon } from "./icons";

export function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return (
    <button type="button" className="btn-secondary print:hidden" onClick={() => window.print()}>
      <Icon name="print" /> {label}
    </button>
  );
}
