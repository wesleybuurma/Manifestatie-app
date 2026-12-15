export function CategorieLabel({ children }: { children: React.ReactNode }) {
  return <span className="label-categorie">{children}</span>;
}

/** Keuzechip (filter of categorie). aria-pressed maakt de keuze hoorbaar voor schermlezers. */
export function KeuzeChip({
  gekozen,
  onKies,
  children,
  soort = 'filter',
}: {
  gekozen: boolean;
  onKies: () => void;
  children: React.ReactNode;
  soort?: 'filter' | 'categorie';
}) {
  return (
    <button type="button" className={`chip chip-${soort}${gekozen ? ' chip-gekozen' : ''}`} aria-pressed={gekozen} onClick={onKies}>
      {children}
    </button>
  );
}
