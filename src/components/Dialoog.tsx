import { useEffect, useRef } from 'react';

/** Eenvoudig modaal venster (onderblad op de telefoon). Esc of tik op de achtergrond sluit. */
export function Onderblad({
  titel,
  open,
  onSluit,
  children,
}: {
  titel: string;
  open: boolean;
  onSluit: () => void;
  children: React.ReactNode;
}) {
  const paneel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const vorige = document.activeElement as HTMLElement | null;
    const eerste = paneel.current?.querySelector<HTMLElement>('input, textarea, button');
    eerste?.focus();
    const toets = (e: KeyboardEvent) => e.key === 'Escape' && onSluit();
    document.addEventListener('keydown', toets);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', toets);
      document.body.style.overflow = '';
      vorige?.focus?.();
    };
  }, [open, onSluit]);

  if (!open) return null;
  return (
    <div className="achtergrond" onClick={onSluit}>
      <div
        ref={paneel}
        className="onderblad"
        role="dialog"
        aria-modal="true"
        aria-label={titel}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="onderblad-greep" aria-hidden="true" />
        <h2 className="onderblad-titel">{titel}</h2>
        {children}
      </div>
    </div>
  );
}

export function Bevestig({
  open,
  titel,
  tekst,
  jaLabel,
  gevaarlijk,
  onJa,
  onNee,
}: {
  open: boolean;
  titel: string;
  tekst: string;
  jaLabel: string;
  gevaarlijk?: boolean;
  onJa: () => void;
  onNee: () => void;
}) {
  return (
    <Onderblad titel={titel} open={open} onSluit={onNee}>
      <p className="onderblad-tekst">{tekst}</p>
      <div className="knoppen-stapel">
        <button type="button" className={`knop ${gevaarlijk ? 'knop-gevaar' : 'knop-primair'}`} onClick={onJa}>
          {jaLabel}
        </button>
        <button type="button" className="knop knop-secundair" onClick={onNee}>
          Annuleren
        </button>
      </div>
    </Onderblad>
  );
}
