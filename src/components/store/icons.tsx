// Small line icons for the storefront (stroke = currentColor)
const paths = {
  bag: "M6 7h12l1 14H5L6 7zM9 7a3 3 0 0 1 6 0",
  check: "M5 12.5l4.5 4.5L19 7.5",
  menu: "M4 7h16M4 12h16M4 17h16",
} as const;

export function StoreIcon({ name, size = 18, className }: { name: keyof typeof paths; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={paths[name]} />
    </svg>
  );
}
