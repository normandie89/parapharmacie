import { COLLECTION_ICONS, isCollectionIcon } from "@/lib/collection-icons";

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
