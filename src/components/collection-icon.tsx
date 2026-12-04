import { COLLECTION_ICONS, isCollectionIcon } from "@/lib/collection-icons";
import { ESPACE_INFO, type EspaceKey } from "@/lib/espaces";

/** Icon of a collection (falls back to the medical cross). */
export function CollectionIcon({ name, size = 22, className }: { name?: string | null; size?: number; className?: string }) {
  const icon = COLLECTION_ICONS[isCollectionIcon(name) ? name : "cross"];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d={icon.d} />
    </svg>
  );
}

/** Icon of an espace (patient / médecin / clinique), see src/lib/espaces.ts. */
export function EspaceIcon({ espace, size = 22, className }: { espace: EspaceKey; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={ESPACE_INFO[espace].d} />
    </svg>
  );
}
