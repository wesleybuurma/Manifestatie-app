import { useEffect } from 'react';

/** Korte, rustige bevestiging onderin beeld (bijv. "Gekopieerd"). */
export function Toast({ tekst, onWeg }: { tekst: string | null; onWeg: () => void }) {
  useEffect(() => {
    if (!tekst) return;
    const t = window.setTimeout(onWeg, 2500);
    return () => window.clearTimeout(t);
  }, [tekst, onWeg]);
  if (!tekst) return null;
  return (
    <div className="toast" role="status">
      {tekst}
    </div>
  );
}

export function FoutMelding({ tekst }: { tekst: string | null }) {
  if (!tekst) return null;
  return (
    <p className="melding melding-fout" role="alert">
      {tekst}
    </p>
  );
}
